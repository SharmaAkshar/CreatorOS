import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertInsideWorkspace,
  detectWorkspaceRoot,
  resolveProjectPaths,
  runTool,
  validateProjectSlug
} from './lib/workspace.mjs';
import { readState } from './lib/state.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function printHelp() {
  console.log(`Usage:
  node scripts/analyze.mjs <local-video-or-url> [options]

Options:
  --project <slug> Active project slug (defaults to PIPELINE_STATE.json projectSlug)
  --name <slug>    Style slug for runs/<project>/references/<slug>/ and styles/<slug>.json
  --lang <en|zh>   Language for rea-video report (default: en)
  --vlm            Pass --vlm to rea-video decompose (requires configured VLM env)
  --probe-only     Only download/copy, run rea-video probe, and scaffold style JSON
  -h, --help       Show this help message`);
}

function parseArgs(argv) {
  const opts = {
    input: '',
    project: '',
    name: '',
    lang: 'en',
    vlm: false,
    probeOnly: false,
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
    } else if (arg === '--name' && next) {
      opts.name = next;
      i++;
    } else if (arg === '--lang' && next) {
      opts.lang = next;
      i++;
    } else if (arg === '--vlm') {
      opts.vlm = true;
    } else if (arg === '--probe-only') {
      opts.probeOnly = true;
    } else if (!arg.startsWith('-') && !opts.input) {
      opts.input = arg;
    }
  }

  return opts;
}

function sanitizeSlug(raw) {
  const slug = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/, '');
  return slug || `reference-${Date.now()}`;
}

function deriveSlug(input) {
  if (/^https?:\/\//i.test(input)) {
    try {
      const url = new URL(input);
      const vid = url.searchParams.get('v');
      if (vid) return sanitizeSlug(vid);
      const parts = url.pathname.split('/').filter(Boolean);
      return sanitizeSlug(parts[parts.length - 1] || url.hostname);
    } catch {
      return sanitizeSlug(input);
    }
  }
  const base = path.basename(input, path.extname(input));
  return sanitizeSlug(base);
}

function runChecked(cmd, args, label, rootDir) {
  console.log(`[analyze] ${label}: ${cmd} ${args.join(' ')}`);
  const res = runTool(cmd, args, { cwd: rootDir, stdio: 'inherit' });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`${cmd} exited with code ${res.status}`);
  }
}

function scaffoldStyleJson(rootDir, styleSlug, projectSlug, probeData) {
  const stylePath = assertInsideWorkspace(rootDir, path.join('styles', `${styleSlug}.json`), 'styleJson');
  if (fs.existsSync(stylePath)) {
    console.log(`[analyze] style already exists, keeping: ${stylePath}`);
    return stylePath;
  }

  fs.mkdirSync(path.dirname(stylePath), { recursive: true });
  const width = Number(probeData.width) || 1080;
  const height = Number(probeData.height) || 1920;
  const fps = Math.round(Number(probeData.fps) || 30);
  const duration = Number(probeData.duration) || 5;

  const template = {
    name: styleSlug,
    description: `Scaffolded style profile from runs/${projectSlug}/references/${styleSlug}`,
    reference: {
      width,
      height,
      fps,
      duration,
      aspectRatio: probeData.aspect_ratio || `${width}:${height}`
    },
    timing: {
      fps,
      duration,
      bpm: 120
    },
    palette: {
      background: '#05070e',
      fog: '#05070e',
      fogDensity: 0.06,
      floor: '#070a14',
      gridPrimary: '#233258',
      gridSecondary: '#111930',
      primary: '#d8e4ff',
      accentA: '#00e5ff',
      accentB: '#ff2e93'
    },
    lighting: {
      environmentIntensity: 0.85,
      ambientColor: '#8aa4ff',
      ambientIntensity: 0.35,
      keyColor: '#fff2df',
      keyIntensity: 2.8,
      rimAColor: '#00e5ff',
      rimAIntensity: 28,
      rimBColor: '#ff2e93',
      rimBIntensity: 26
    },
    post: {
      exposure: 1.12,
      bloom: {
        enabled: true,
        strength: 0.42,
        radius: 0.55,
        threshold: 0.72
      }
    },
    typography: {
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
      textColor: '#f8fafc',
      mutedColor: 'rgba(226, 232, 240, 0.78)',
      accentColor: '#00e5ff',
      badgeBg: 'rgba(0, 229, 255, 0.14)',
      badgeBorder: 'rgba(0, 229, 255, 0.42)',
      captionBg: 'rgba(5, 7, 14, 0.72)'
    }
  };

  fs.writeFileSync(stylePath, JSON.stringify(template, null, 2) + '\n', 'utf8');
  console.log(`[analyze] scaffolded style profile -> styles/${styleSlug}.json`);
  console.log(`[analyze] reminder: create matching styles/${styleSlug}.md and run npm run styles:check`);
  return stylePath;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.input) {
    printHelp();
    process.exitCode = opts.help ? 0 : 1;
    return;
  }

  const { rootDir } = detectWorkspaceRoot({ scriptDir: __dirname });
  const state = readState(rootDir);
  const rawProject = opts.project || state.projectSlug;
  if (!rawProject) {
    throw new Error(
      'No project slug specified and PIPELINE_STATE.json has no active projectSlug. ' +
      'Pass --project <project-slug> or run `npm run state -- new-project <project-slug>`.'
    );
  }
  const projectPaths = resolveProjectPaths(rootDir, rawProject);
  const styleSlug = validateProjectSlug(opts.name || deriveSlug(opts.input), 'styleSlug');

  const refDir = assertInsideWorkspace(
    rootDir,
    path.join(projectPaths.referencesDir, styleSlug),
    'referenceDir'
  );
  fs.mkdirSync(refDir, { recursive: true });

  let videoPath;
  if (/^https?:\/\//i.test(opts.input)) {
    videoPath = path.join(refDir, 'source.mp4');
    runChecked(
      'yt-dlp',
      [
        '-f',
        'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b',
        '--merge-output-format',
        'mp4',
        '-o',
        videoPath,
        opts.input
      ],
      'downloading reference video',
      rootDir
    );
  } else {
    const resolved = path.resolve(rootDir, opts.input);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Input file not found: ${resolved}`);
    }
    const ext = path.extname(resolved) || '.mp4';
    videoPath = path.join(refDir, `source${ext}`);
    if (path.resolve(resolved) !== path.resolve(videoPath)) {
      fs.copyFileSync(resolved, videoPath);
      console.log(`[analyze] copied source -> ${path.relative(rootDir, videoPath)}`);
    }
  }

  console.log(`[analyze] probing ${path.relative(rootDir, videoPath)}`);
  const probeRes = runTool('rea-video', ['probe', videoPath], { cwd: rootDir });
  if (probeRes.error) throw probeRes.error;
  if (probeRes.status !== 0) {
    throw new Error(`rea-video probe failed (exit ${probeRes.status}): ${probeRes.stderr}`);
  }

  const probeJsonPath = path.join(refDir, 'probe.json');
  fs.writeFileSync(probeJsonPath, probeRes.stdout, 'utf8');
  console.log(`[analyze] wrote probe -> ${path.relative(rootDir, probeJsonPath)}`);

  let probeData = {};
  try {
    probeData = JSON.parse(probeRes.stdout);
  } catch {
    probeData = {};
  }

  if (!opts.probeOnly) {
    const reaOutDir = path.join(refDir, 'rea');
    const decomposeArgs = ['decompose', videoPath, '-o', reaOutDir, '--lang', opts.lang];
    if (opts.vlm) decomposeArgs.push('--vlm');
    runChecked('rea-video', decomposeArgs, 'decomposing reference video', rootDir);
  }

  scaffoldStyleJson(rootDir, styleSlug, projectPaths.slug, probeData);
  console.log(`[analyze] done. Render with: npm run render -- --project ${projectPaths.slug} --style ${styleSlug}`);
}

try {
  main();
} catch (err) {
  console.error('[analyze] failed:', err.message || err);
  process.exitCode = 1;
}
