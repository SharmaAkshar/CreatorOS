#!/usr/bin/env python3
"""CreatorOS fallback audio helper: no bundled assets or unverified external code."""
import argparse
import asyncio
import json
import math
import re
import shutil
import struct
import subprocess
import wave
from pathlib import Path

WORKSPACE_MARKERS = ('AGENTS.md', 'package.json', 'PIPELINE_STATE.json')
SLUG_RE = re.compile(r'^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$')


def detect_workspace_root() -> Path:
    for start in (Path.cwd().resolve(), Path(__file__).resolve().parent):
        cur = start
        while True:
            if all((cur / m).exists() for m in WORKSPACE_MARKERS):
                return cur
            if cur.parent == cur:
                break
            cur = cur.parent
        nested = start / 'CreatorOS'
        if all((nested / m).exists() for m in WORKSPACE_MARKERS):
            return nested
    raise RuntimeError('Could not detect CreatorOS workspace root (missing AGENTS.md, package.json, PIPELINE_STATE.json).')


def assert_inside_workspace(root: Path, candidate: Path, label: str = 'path') -> Path:
    resolved_root = root.resolve()
    resolved_target = (resolved_root / candidate).resolve() if not candidate.is_absolute() else candidate.resolve()
    try:
        resolved_target.relative_to(resolved_root)
    except ValueError as exc:
        raise ValueError(f'Workspace boundary violation for {label}: {resolved_target} is outside {resolved_root}') from exc
    return resolved_target


def resolve_project_slug(root: Path, cli_project: str) -> str:
    slug = (cli_project or '').strip()
    if not slug:
        state_file = root / 'PIPELINE_STATE.json'
        if state_file.is_file():
            state = json.loads(state_file.read_text(encoding='utf8'))
            slug = (state.get('projectSlug') or '').strip()
    if not slug:
        raise ValueError('Provide --project <slug> or --out-dir runs/<slug>/audio (or initialize a project in PIPELINE_STATE.json).')
    if not SLUG_RE.match(slug):
        raise ValueError(f'Invalid project slug "{slug}": use lowercase alphanumeric and hyphens only.')
    return slug


def require_bin(name: str) -> str:
    found = shutil.which(name)
    if not found:
        raise RuntimeError(f'Required binary "{name}" not found on PATH. See DEPENDENCIES.md.')
    return found


def ffmpeg(*args):
    ffmpeg_bin = require_bin('ffmpeg')
    subprocess.run([ffmpeg_bin, '-hide_banner', '-loglevel', 'error', '-y', *map(str, args)], check=True)


def duration_of(file):
    ffprobe_bin = require_bin('ffprobe')
    return float(subprocess.check_output([ffprobe_bin, '-v', 'error', '-show_entries',
        'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', str(file)], text=True).strip())


async def synthesize(text, voice, rate, dest):
    import edge_tts
    words = []
    with dest.open('wb') as output:
        async for event in edge_tts.Communicate(text, voice, rate=rate, boundary='WordBoundary').stream():
            if event['type'] == 'audio':
                output.write(event['data'])
            elif event['type'] == 'WordBoundary':
                start = event['offset'] / 10_000_000
                dur = event['duration'] / 10_000_000
                words.append({'word': event['text'], 'start': start, 'end': start+dur, 'duration': dur})
    return words


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


def create_music(path, duration, bpm, cuts):
    # Original procedural placeholder, not a library recording. Quiet tonal bed + cut accents.
    rate = 24000
    beat = 60 / bpm
    with wave.open(str(path), 'wb') as out:
        out.setnchannels(1); out.setsampwidth(2); out.setframerate(rate)
        for start in range(0, int(rate * duration), rate):
            frames = bytearray()
            for i in range(start, min(start + rate, int(rate * duration))):
                t = i / rate
                fade = max(0, min(1, t/0.4, (duration-t)/0.6))
                pulse = math.exp(-6*(t % beat))
                note = 0.025*(math.sin(2*math.pi*110*t) + 0.5*math.sin(2*math.pi*164.81*t))
                note += 0.025*pulse*math.sin(2*math.pi*55*t)
                for cut in cuts:
                    delta = t-cut
                    if 0 <= delta < 0.18:
                        note += 0.035*math.exp(-23*delta)*math.sin(2*math.pi*(95*delta-100*delta**2))
                frames.extend(struct.pack('<h', int(max(-1,min(1,note*fade))*32767)))
            out.writeframesraw(frames)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--project', default='', help='Project slug (writes to runs/<project>/audio)')
    p.add_argument('--script', default=''); p.add_argument('--script-file', default='')
    p.add_argument('--style', default='zelva'); p.add_argument('--duration', type=float, default=10)
    p.add_argument('--tail', type=float, default=0); p.add_argument('--bpm', type=float, default=0)
    p.add_argument('--cuts', default=''); p.add_argument('--hits', default='')
    p.add_argument('--voice', default='en-US-AndrewNeural'); p.add_argument('--rate', default='+0%')
    p.add_argument('--out-dir', default='', help='Explicit project-relative output dir inside workspace')
    p.add_argument('--offline-vo', action='store_true')
    p.add_argument('--reuse-vo', action='store_true'); a = p.parse_args()
    if a.duration <= 0 or a.tail < 0 or a.bpm < 0: p.error('duration must be positive; tail and bpm nonnegative')
    if a.offline_vo and a.reuse_vo: p.error('choose either offline or reuse voice')

    root = detect_workspace_root()
    if a.out_dir:
        target = assert_inside_workspace(root, Path(a.out_dir), 'out-dir')
    else:
        slug = resolve_project_slug(root, a.project)
        target = assert_inside_workspace(root, Path('runs') / slug / 'audio', 'out-dir')

    target.mkdir(parents=True, exist_ok=True)
    vo = target/'vo.mp3'; wordfile = target/'vo_words.json'
    if a.reuse_vo:
        if not vo.is_file(): p.error('--reuse-vo requires an existing vo.mp3')
        words = json.loads(wordfile.read_text(encoding='utf8')) if wordfile.exists() else []
    elif a.offline_vo:
        ffmpeg('-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t',a.duration,'-c:a','libmp3lame',vo)
        words = []
        print('OFFLINE PLACEHOLDER: silent narration; not an approved voiceover.')
    else:
        script_path = assert_inside_workspace(root, Path(a.script_file), 'script-file') if a.script_file else None
        text = script_path.read_text(encoding='utf8') if script_path else a.script
        if not text.strip(): p.error('provide --script or --script-file, or use explicit --offline-vo')
        words = asyncio.run(synthesize(text,a.voice,a.rate,vo))
    write_json(wordfile,words)
    captions=[]
    for i in range(0,len(words),5):
        chunk=words[i:i+5]; st=chunk[0]['start']; en=chunk[-1]['end']
        captions.append({'start':st,'end':en,'startSec':st,'endSec':en,'text':' '.join(w['word'] for w in chunk),'highlight':chunk[-1]['word']})
    write_json(target/'captions.json',captions)
    duration=max(a.duration,duration_of(vo))+a.tail
    bpm=a.bpm or 120
    style = assert_inside_workspace(root, Path('styles')/(a.style+'.json'), 'style')
    if not a.bpm and style.is_file():
        bpm=json.loads(style.read_text(encoding='utf8')).get('timing',{}).get('bpm',120) or 120
    cuts=[float(x) for x in (a.cuts+','+a.hits).split(',') if x.strip()]
    bed=target/'procedural_bed.wav'; create_music(bed,duration,bpm,cuts)
    ffmpeg('-i',bed,'-c:a','libmp3lame',target/'bgm.mp3')
    ffmpeg('-i',vo,'-i',bed,'-filter_complex',
           '[0:a]apad,aresample=48000[v];[1:a]aresample=48000[m];[v][m]amix=inputs=2:duration=shortest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]',
           '-map','[a]','-t',duration,'-ar','48000','-ac','2','-c:a','pcm_s16le',target/'final_mix.wav')
    print(f'Audio files written to {target}. Review narration, captions and mix before approval.')


if __name__ == '__main__': main()
