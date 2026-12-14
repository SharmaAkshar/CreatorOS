import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const WORKSPACE_MARKERS = ['AGENTS.md', 'package.json', 'PIPELINE_STATE.json'];
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
export const WINDOWS_RESERVED_SLUGS = new Set([
  'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9'
]);

/**
 * Checks whether a directory contains all CreatorOS workspace markers.
 */
export function hasWorkspaceMarkers(dir) {
  if (!dir || !fs.existsSync(dir)) return false;
  for (const marker of WORKSPACE_MARKERS) {
    if (!fs.existsSync(path.join(dir, marker))) return false;
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    if (pkg.name && pkg.name !== 'creatoros') return false;
  } catch {
    return false;
  }
  return true;
}

function walkUpwardForRoot(startDir) {
  let cur = path.resolve(startDir);
  while (true) {
    if (hasWorkspaceMarkers(cur)) return cur;
    const parent = path.dirname(cur);
    if (parent === cur) return null;
    cur = parent;
  }
}

/**
 * Automatically detects the CreatorOS root directory from CWD, a parent publishing-kit
 * directory containing ./CreatorOS, or an optional scriptDir fallback.
 */
export function detectWorkspaceRoot({ startDir = process.cwd(), scriptDir = null } = {}) {
  const resolvedStart = path.resolve(startDir);

  const directOrAncestor = walkUpwardForRoot(resolvedStart);
  if (directOrAncestor) {
    return {
      rootDir: directOrAncestor,
      detectedFrom: resolvedStart,
      nestedFromParent: false
    };
  }

  const nestedChild = path.join(resolvedStart, 'CreatorOS');
  if (hasWorkspaceMarkers(nestedChild)) {
    return {
      rootDir: nestedChild,
      detectedFrom: resolvedStart,
      nestedFromParent: true
    };
  }

  if (scriptDir) {
    const fromScript = walkUpwardForRoot(scriptDir);
    if (fromScript) {
      return {
        rootDir: fromScript,
        detectedFrom: resolvedStart,
        nestedFromParent: false
      };
    }
  }

  throw new Error(
    `Could not locate CreatorOS workspace root from "${resolvedStart}". ` +
    `Expected markers (${WORKSPACE_MARKERS.join(', ')}) in current/ancestor directory or ./CreatorOS.`
  );
}

/**
 * Ensures targetPath resolves strictly inside rootDir to prevent workspace escape.
 */
export function assertInsideWorkspace(rootDir, targetPath, label = 'path') {
  if (typeof targetPath !== 'string' || !targetPath.trim()) {
    throw new Error(`Invalid ${label}: path must be a non-empty string.`);
  }
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, targetPath);
  const rel = path.relative(resolvedRoot, resolvedTarget);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error(
      `Workspace boundary violation for ${label}: "${targetPath}" resolves to "${resolvedTarget}", outside "${resolvedRoot}".`
    );
  }
  return resolvedTarget;
}

/**
 * Validates a project or style slug (lowercase alphanumeric + hyphens, non-reserved).
 */
export function validateProjectSlug(slug, label = 'projectSlug') {
  if (typeof slug !== 'string') {
    throw new Error(`Invalid ${label}: expected string, got ${typeof slug}.`);
  }
  const trimmed = slug.trim();
  if (!SLUG_RE.test(trimmed)) {
    throw new Error(
      `Invalid ${label} "${slug}": must be lowercase alphanumeric and hyphens only (1-64 chars, no leading/trailing hyphen).`
    );
  }
  if (WINDOWS_RESERVED_SLUGS.has(trimmed)) {
    throw new Error(`Invalid ${label} "${slug}": reserved OS filename.`);
  }
  return trimmed;
}

/**
 * Resolves all standardized project-relative paths inside runs/<projectSlug>/.
 */
export function resolveProjectPaths(rootDir, projectSlug) {
  const slug = validateProjectSlug(projectSlug);
  const runDir = assertInsideWorkspace(rootDir, path.join('runs', slug), 'runDir');
  const check = (sub, label) => assertInsideWorkspace(rootDir, path.join(runDir, sub), label);

  return {
    slug,
    runDir,
    script: check('script.md', 'script'),
    referencesDir: check('references', 'referencesDir'),
    storyboardDir: check('storyboard', 'storyboardDir'),
    audioDir: check('audio', 'audioDir'),
    vo: check(path.join('audio', 'vo.mp3'), 'vo'),
    voWords: check(path.join('audio', 'vo_words.json'), 'voWords'),
    captions: check(path.join('audio', 'captions.json'), 'captions'),
    bgm: check(path.join('audio', 'bgm.mp3'), 'bgm'),
    finalMix: check(path.join('audio', 'final_mix.wav'), 'finalMix'),
    breakdownMd: check('shot-breakdown.md', 'breakdownMd'),
    breakdownJson: check('shot-breakdown.json', 'breakdownJson'),
    shotsDir: check('shots', 'shotsDir'),
    clipsDir: check('clips', 'clipsDir'),
    sceneDir: check('scene', 'sceneDir'),
    sceneFile: check(path.join('scene', 'scene.js'), 'sceneFile'),
    editDir: check('edit', 'editDir'),
    roughCut: check(path.join('edit', 'rough-cut.mp4'), 'roughCut'),
    preview: check(path.join('edit', 'preview.mp4'), 'preview'),
    outputDir: check('output', 'outputDir'),
    finalVideo: check(path.join('output', 'final.mp4'), 'finalVideo'),
    stateSnapshot: check('pipeline-state.json', 'stateSnapshot')
  };
}

/**
 * Runs a CLI tool synchronously with Windows cmd.exe fallback on ENOENT.
 */
export function runTool(cmd, args = [], opts = {}) {
  const { cwd = process.cwd(), stdio = 'pipe', env = process.env, maxBuffer = 16 * 1024 * 1024 } = opts;
  let res = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    stdio,
    env,
    maxBuffer
  });
  if (res.error && res.error.code === 'ENOENT' && process.platform === 'win32') {
    res = spawnSync('cmd.exe', ['/d', '/s', '/c', cmd, ...args], {
      cwd,
      encoding: 'utf8',
      windowsHide: true,
      stdio,
      env,
      maxBuffer
    });
  }
  return res;
}

/**
 * Cross-platform Python 3.10+ executable detector (avoids Windows Store alias traps).
 */
export function detectPythonBinary(cwd = process.cwd()) {
  const candidates = process.platform === 'win32'
    ? [
        { cmd: 'python', baseArgs: [] },
        { cmd: 'py', baseArgs: ['-3'] },
        { cmd: 'python3', baseArgs: [] }
      ]
    : [
        { cmd: 'python3', baseArgs: [] },
        { cmd: 'python', baseArgs: [] }
      ];

  for (const candidate of candidates) {
    const res = runTool(candidate.cmd, [...candidate.baseArgs, '--version'], { cwd });
    if (res.status !== 0) continue;
    const text = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
    const match = text.match(/Python\s+(\d+)\.(\d+)\.(\d+)/i);
    if (!match) continue;
    const major = Number(match[1]);
    const minor = Number(match[2]);
    const version = `${major}.${minor}.${match[3]}`;
    if (major === 3 && minor >= 10) {
      return {
        found: true,
        cmd: candidate.cmd,
        baseArgs: candidate.baseArgs,
        version,
        display: `Python ${version} (${[candidate.cmd, ...candidate.baseArgs].join(' ')})`
      };
    }
  }

  return {
    found: false,
    cmd: null,
    baseArgs: [],
    version: null,
    reason: 'Python 3.10+ not found on PATH. Install Python 3.10+ from https://www.python.org/downloads/ and ensure it is on PATH.'
  };
}

/**
 * Prefers verified system FFmpeg on PATH; lazily falls back to optional ffmpeg-static.
 */
export async function resolveFfmpegBinary(cwd = process.cwd()) {
  const probe = runTool('ffmpeg', ['-version'], { cwd });
  if (probe.status === 0) {
    const firstLine = (probe.stdout || probe.stderr || '').split(/\r?\n/)[0]?.trim() || 'ffmpeg';
    return { bin: 'ffmpeg', source: 'system', version: firstLine };
  }

  try {
    const mod = await import('ffmpeg-static');
    const staticBin = mod?.default;
    if (staticBin && fs.existsSync(staticBin)) {
      const staticProbe = runTool(staticBin, ['-version'], { cwd });
      if (staticProbe.status === 0) {
        const firstLine = (staticProbe.stdout || staticProbe.stderr || '').split(/\r?\n/)[0]?.trim() || 'ffmpeg-static';
        return { bin: staticBin, source: 'ffmpeg-static', version: firstLine };
      }
    }
  } catch {
    // optionalDependency not installed
  }

  throw new Error(
    'FFmpeg binary not found on system PATH and optional ffmpeg-static fallback is unavailable. ' +
    'Install FFmpeg (Windows: winget install Gyan.FFmpeg, macOS: brew install ffmpeg, Linux: apt install ffmpeg) and ensure ffmpeg/ffprobe are on PATH.'
  );
}

export function firstLine(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) || '';
}
