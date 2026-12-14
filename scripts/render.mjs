import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import {
  assertInsideWorkspace,
  detectPythonBinary,
  detectWorkspaceRoot,
  resolveFfmpegBinary,
  resolveProjectPaths,
  runTool
} from './lib/workspace.mjs';
import { readState } from './lib/state.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function printHelp() {
  console.log(`CreatorOS Local Vite + Three.js Renderer

Usage:
  npm run render -- [options]

Options:
  --project <slug>   Project slug (defaults output to runs/<slug>/output/final.mp4)
  --scene <name>     Scene name ("demo", "template", or "project" for runs/<slug>/scene/scene.js)
  --style <slug>     Style profile in styles/<slug>.json (default: cyber-obsidian)
  --out <relpath>    Explicit output MP4 path inside workspace
  --width <px>       Video width in pixels (default: 1080)
  --height <px>      Video height in pixels (default: 1920)
  --fps <num>        Frame rate (default: 30)
  --duration <sec>   Duration in seconds (default: 5)
  --crf <num>        H.264 CRF quality (default: 18)
  --bpm <num>        Override BPM from style JSON
  --title <text>     Title overlay text
  --subtitle <text>  Subtitle overlay text
  --audio <relpath>  Explicit audio file inside workspace
  --no-audio         Render video-only without audio
  --offline-audio    Explicitly generate silent placeholder + procedural bed for test renders
  --no-bloom         Disable bloom post-processing
  --no-overlays      Disable title/subtitle/caption overlays
  --poster           Save frame 0 PNG beside output
  --sheet            Save 3x2 contact sheet JPG beside output
  -h, --help         Show this help`);
}

function parseArgs(argv) {
  const opts = {
    project: '',
    scene: '',
    style: 'cyber-obsidian',
    out: '',
    width: 1080,
    height: 1920,
    fps: 30,
    duration: 5,
    crf: 18,
    bpm: '',
    title: '',
    subtitle: '',
    model: '',
    audio: '',
    autoAudio: true,
    offlineAudio: false,
    bloom: true,
    overlays: true,
    poster: false,
    sheet: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--project' && next) {
      opts.project = next;
      i++;
    } else if (arg === '--scene' && next) {
      opts.scene = next;
      i++;
    } else if (arg === '--style' && next) {
      opts.style = next;
      i++;
    } else if (arg === '--out' && next) {
      opts.out = next;
      i++;
    } else if (arg === '--width' && next) {
      opts.width = Number(next);
      i++;
    } else if (arg === '--height' && next) {
      opts.height = Number(next);
      i++;
    } else if (arg === '--fps' && next) {
      opts.fps = Number(next);
      i++;
    } else if (arg === '--duration' && next) {
      opts.duration = Number(next);
      i++;
    } else if (arg === '--crf' && next) {
      opts.crf = Number(next);
      i++;
    } else if (arg === '--bpm' && next) {
      opts.bpm = next;
      i++;
    } else if (arg === '--title' && next) {
      opts.title = next;
      i++;
    } else if (arg === '--subtitle' && next) {
      opts.subtitle = next;
      i++;
    } else if (arg === '--model' && next) {
      opts.model = next;
      i++;
    } else if (arg === '--audio' && next) {
      opts.audio = next;
      i++;
    } else if (arg === '--no-audio') {
      opts.autoAudio = false;
    } else if (arg === '--offline-audio') {
      opts.offlineAudio = true;
    } else if (arg === '--no-bloom') {
      opts.bloom = false;
    } else if (arg === '--no-overlays') {
      opts.overlays = false;
    } else if (arg === '--poster') {
      opts.poster = true;
    } else if (arg === '--sheet') {
      opts.sheet = true;
    }
  }

  return opts;
}

function withoutExt(filePath) {
  const parsed = path.parse(filePath);
  return path.join(parsed.dir, parsed.name);
}

function generateContactSheet(ffmpegBin, videoPath, duration, sheetPath) {
  const sampleFps = Math.max(0.2, 6 / Math.max(0.5, duration));
  const args = [
    '-y',
    '-i',
    videoPath,
    '-vf',
    `fps=${sampleFps.toFixed(4)},scale=360:-1,tile=3x2`,
    '-frames:v',
    '1',
    '-q:v',
    '3',
    sheetPath
  ];
  const res = spawnSync(ffmpegBin, args, { encoding: 'utf8', windowsHide: true });
  if (res.status !== 0) {
    throw new Error(`Contact sheet generation failed:\n${res.stderr}`);
  }
  console.log(`[render] contact sheet -> ${sheetPath}`);
}

function probeOutput(outPath, { expectAudio = false } = {}) {
  const res = runTool(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration,size',
      '-show_entries',
      'stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels',
      '-of',
      'json',
      outPath
    ]
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe failed on ${outPath}: ${res.stderr}`);
  }
  const info = JSON.parse(res.stdout || '{}');
  const streams = info.streams || [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStream = streams.find((s) => s.codec_type === 'audio');
  const dur = info.format?.duration || '?';
  const size = info.format?.size || '?';
  console.log(
    `[render] ffprobe: video=${videoStream?.codec_name || 'none'} ${videoStream?.width || '?'}x${videoStream?.height || '?'} ` +
      `@${videoStream?.r_frame_rate || '?'} | audio=${audioStream?.codec_name || 'none'} ` +
      `${audioStream?.sample_rate || '-'}Hz ${audioStream?.channels || '-'}ch | dur=${dur}s size=${size}`
  );
  if (expectAudio) {
    if (!audioStream || audioStream.codec_name !== 'aac') {
      throw new Error(
        `Audio verification failed on ${outPath}: expected codec_name=aac, got ${audioStream?.codec_name || 'none'}`
      );
    }
    console.log('[render] audio verified: aac stream present');
  }
  return info;
}

function resolveOrBuildAudio(rootDir, projectPaths, opts) {
  if (opts.audio) {
    const resolved = assertInsideWorkspace(rootDir, opts.audio, 'audio');
    if (!fs.existsSync(resolved)) {
      throw new Error(`Audio file not found: ${resolved}`);
    }
    return resolved;
  }
  if (!opts.autoAudio) {
    return '';
  }

  if (projectPaths) {
    const projectMix = projectPaths.finalMix;
    if (fs.existsSync(projectMix) && fs.statSync(projectMix).size > 1000) {
      console.log(`[render] auto-attaching project audio -> ${path.relative(rootDir, projectMix)}`);
      return projectMix;
    }
  }

  if (!opts.offlineAudio) {
    console.log('[render] no project audio mix found; rendering video-only (pass --audio or --offline-audio to attach audio).');
    return '';
  }

  if (!projectPaths) {
    throw new Error('--offline-audio requires --project <slug> so audio stays inside runs/<project>/audio/.');
  }

  const builderScript = path.join(rootDir, 'skills', 'audio-director', 'scripts', 'build_audio.py');
  if (!fs.existsSync(builderScript)) {
    throw new Error('audio-director build_audio.py not found; cannot build --offline-audio.');
  }
  const py = detectPythonBinary(rootDir);
  if (!py.found) {
    throw new Error(`Cannot build --offline-audio: ${py.reason}`);
  }

  console.log(`[render] building procedural test audio -> runs/${projectPaths.slug}/audio/final_mix.wav`);
  const buildArgs = [
    ...py.baseArgs,
    builderScript,
    '--project',
    projectPaths.slug,
    '--style',
    opts.style,
    '--duration',
    String(opts.duration),
    '--offline-vo'
  ];
  if (opts.bpm) {
    buildArgs.push('--bpm', String(opts.bpm));
  }
  const res = runTool(py.cmd, buildArgs, { cwd: rootDir, stdio: 'inherit' });
  if (res.status !== 0 || !fs.existsSync(projectPaths.finalMix)) {
    throw new Error(`Failed to synthesize test audio mix (exit ${res.status})`);
  }
  return projectPaths.finalMix;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  if (!Number.isFinite(opts.width) || opts.width <= 0 || !Number.isFinite(opts.height) || opts.height <= 0) {
    throw new Error(`Invalid dimensions: ${opts.width}x${opts.height}`);
  }
  if (!Number.isFinite(opts.fps) || opts.fps <= 0 || !Number.isFinite(opts.duration) || opts.duration <= 0) {
    throw new Error(`Invalid fps/duration: ${opts.fps}fps / ${opts.duration}s`);
  }

  const { rootDir } = detectWorkspaceRoot({ scriptDir: __dirname });
  const state = readState(rootDir);
  const activeSlug = opts.project || state.projectSlug || '';
  const projectPaths = activeSlug ? resolveProjectPaths(rootDir, activeSlug) : null;

  let outPath;
  if (opts.out) {
    outPath = assertInsideWorkspace(rootDir, opts.out, 'out');
  } else if (projectPaths) {
    outPath = projectPaths.finalVideo;
  } else {
    throw new Error(
      'No output path specified and no active projectSlug in PIPELINE_STATE.json. ' +
      'Pass --project <slug> (outputs to runs/<slug>/output/final.mp4) or --out runs/<slug>/output/<file>.mp4.'
    );
  }

  const stylePath = assertInsideWorkspace(rootDir, path.join('styles', `${opts.style}.json`), 'style');
  if (!fs.existsSync(stylePath)) {
    throw new Error(`Style JSON not found: styles/${opts.style}.json`);
  }

  const indexPath = path.join(rootDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error('Missing index.html in CreatorOS root; cannot start Vite renderer.');
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const audioPath = resolveOrBuildAudio(rootDir, projectPaths, opts);

  const ffmpegInfo = await resolveFfmpegBinary(rootDir);
  const ffmpegBin = ffmpegInfo.bin;
  const totalFrames = Math.max(1, Math.round(opts.duration * opts.fps));

  let resolvedScene = opts.scene;
  let projectSceneUrl = '';
  if (projectPaths && fs.existsSync(projectPaths.sceneFile) && (!resolvedScene || resolvedScene === 'project')) {
    resolvedScene = 'project';
    projectSceneUrl = `/runs/${projectPaths.slug}/scene/scene.js`;
  } else if (!resolvedScene) {
    resolvedScene = 'demo';
  }

  console.log(
    `[render] scene=${resolvedScene} style=${opts.style} ${opts.width}x${opts.height} @ ${opts.fps}fps ` +
      `(${opts.duration}s, ${totalFrames} frames) -> ${path.relative(rootDir, outPath)}`
  );
  console.log(`[render] ffmpeg=${ffmpegBin} (${ffmpegInfo.source})`);

  const viteServer = await createServer({
    root: rootDir,
    logLevel: 'error',
    server: {
      host: '127.0.0.1',
      port: 0,
      strictPort: false
    }
  });

  let browser;
  try {
    await viteServer.listen();
    const address = viteServer.httpServer.address();
    const port = typeof address === 'object' && address ? address.port : 5173;

    const query = new URLSearchParams({
      render: '1',
      scene: resolvedScene,
      style: opts.style,
      width: String(opts.width),
      height: String(opts.height),
      fps: String(opts.fps),
      duration: String(opts.duration),
      bloom: opts.bloom ? '1' : '0',
      overlays: opts.overlays ? '1' : '0'
    });
    if (projectPaths) query.set('project', projectPaths.slug);
    if (projectSceneUrl) query.set('projectScene', projectSceneUrl);
    if (projectPaths && fs.existsSync(projectPaths.captions)) {
      query.set('captions', `/runs/${projectPaths.slug}/audio/captions.json`);
    }
    if (opts.bpm) query.set('bpm', String(opts.bpm));
    if (opts.title) query.set('title', opts.title);
    if (opts.subtitle) query.set('subtitle', opts.subtitle);
    if (opts.model) query.set('model', opts.model);

    const url = `http://127.0.0.1:${port}/?${query.toString()}`;

    browser = await chromium.launch({
      headless: true,
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-swiftshader'
      ]
    });

    const context = await browser.newContext({
      viewport: { width: opts.width, height: opts.height },
      deviceScaleFactor: 1
    });
    const page = await context.newPage();

    const pageErrors = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
      console.error('[render:pageerror]', err);
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.__STUDIO__.ready);
    if (pageErrors.length > 0) {
      throw new Error(`Scene initialization threw runtime error(s): ${pageErrors.join(' | ')}`);
    }

    const ffmpegArgs = [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(opts.fps),
      '-i', '-'
    ];

    if (audioPath) {
      ffmpegArgs.push('-i', audioPath);
    }

    ffmpegArgs.push(
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', String(opts.crf),
      '-preset', 'medium',
      '-movflags', '+faststart'
    );

    if (audioPath) {
      ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
    }

    ffmpegArgs.push(outPath);

    const ffmpeg = spawn(ffmpegBin, ffmpegArgs, {
      stdio: ['pipe', 'ignore', 'pipe'],
      windowsHide: true
    });

    let ffmpegStderr = '';
    ffmpeg.stderr.on('data', (chunk) => {
      ffmpegStderr += chunk.toString();
    });

    const ffmpegExit = once(ffmpeg, 'close');

    for (let frame = 0; frame < totalFrames; frame++) {
      const time = frame / opts.fps;
      const progress = totalFrames > 1 ? frame / totalFrames : 0;

      await page.evaluate(
        ({ f, t, p }) => window.__STUDIO__.seek(f, t, p),
        { f: frame, t: time, p: progress }
      );

      const pngBuffer = await page.screenshot({ type: 'png' });

      if (frame === 0 && opts.poster) {
        const posterPath = assertInsideWorkspace(rootDir, `${withoutExt(outPath)}.poster.png`, 'poster');
        fs.writeFileSync(posterPath, pngBuffer);
        console.log(`[render] poster -> ${path.relative(rootDir, posterPath)}`);
      }

      if (!ffmpeg.stdin.write(pngBuffer)) {
        await once(ffmpeg.stdin, 'drain');
      }

      if ((frame + 1) % 15 === 0 || frame === totalFrames - 1) {
        console.log(`[render] frame ${frame + 1}/${totalFrames}`);
      }
    }

    ffmpeg.stdin.end();
    const [exitCode] = await ffmpegExit;
    if (exitCode !== 0) {
      throw new Error(`FFmpeg exited with code ${exitCode}:\n${ffmpegStderr}`);
    }

    console.log(`[render] complete -> ${path.relative(rootDir, outPath)}`);
    probeOutput(outPath, { expectAudio: Boolean(audioPath) });

    if (opts.sheet) {
      const sheetPath = assertInsideWorkspace(rootDir, `${withoutExt(outPath)}.sheet.jpg`, 'sheet');
      generateContactSheet(ffmpegBin, outPath, opts.duration, sheetPath);
    }
  } finally {
    if (browser) {
      await browser.close();
    }
    await viteServer.close();
  }
}

main().catch((err) => {
  console.error('[render] failed:', err.message || err);
  process.exitCode = 1;
});
