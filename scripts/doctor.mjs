import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectWorkspaceRoot, firstLine, runTool } from './lib/workspace.mjs';
import { validateStateFile } from './lib/state.mjs';
import { inspectEnvironment, parseSemverTuple } from './lib/capabilities.mjs';
import { validateStyles } from './lib/styles.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { rootDir: ROOT_DIR, nestedFromParent } = detectWorkspaceRoot({ scriptDir: __dirname });

const results = [];
function record(status, name, detail, fix = null) {
  results.push({ status, name, detail, fix });
}

async function main() {
  console.log(`CreatorOS — Environment Doctor (${ROOT_DIR})`);
  if (nestedFromParent) {
    console.log('Note: auto-detected CreatorOS root inside parent directory.\n');
  } else {
    console.log('');
  }

  const env = await inspectEnvironment(ROOT_DIR);
  const stateCheck = validateStateFile(ROOT_DIR);
  const styleCheck = validateStyles(ROOT_DIR);

  // 1. Core CLI binaries
  record(
    env.binaries.node.ok ? 'OK' : 'FAIL',
    'node',
    env.binaries.node.version,
    env.binaries.node.ok ? null : 'Install Node.js >= 20 from https://nodejs.org/'
  );
  record(env.binaries.npm.ok ? 'OK' : 'FAIL', 'npm', env.binaries.npm.detail, env.binaries.npm.ok ? null : 'Install npm with Node.js');
  record(env.binaries.git.ok ? 'OK' : 'FAIL', 'git', env.binaries.git.detail, env.binaries.git.ok ? null : 'Install Git');

  if (env.binaries.ffmpeg.ok) {
    record('OK', 'ffmpeg (system)', env.binaries.ffmpeg.detail);
  } else if (env.npmPackages['ffmpeg-static'].installed) {
    record('WARN', 'ffmpeg (fallback)', 'System ffmpeg not on PATH; using optional ffmpeg-static fallback', 'Install system FFmpeg for best compatibility');
  } else {
    record('FAIL', 'ffmpeg', 'Not found on PATH and ffmpeg-static not installed', 'Install FFmpeg (winget install Gyan.FFmpeg / brew install ffmpeg)');
  }

  record(env.binaries.ffprobe.ok ? 'OK' : 'FAIL', 'ffprobe', env.binaries.ffprobe.detail, env.binaries.ffprobe.ok ? null : 'Install FFmpeg with ffprobe on PATH');

  // 2. Python + video-analysis / audio tools (optional unless those workflows are used)
  if (env.python.found) {
    record('OK', 'python', env.python.display);
  } else {
    record('WARN', 'python', env.python.reason, 'Install Python 3.10+ for audio-director, rea-video, and watch');
  }

  record(
    env.binaries.ytdlp.ok ? 'OK' : 'INFO',
    'yt-dlp (optional)',
    env.binaries.ytdlp.ok ? env.binaries.ytdlp.detail : 'not installed (only needed for Step 4 URL downloads)'
  );
  record(
    env.binaries.reaVideo.ok ? 'OK' : 'INFO',
    'rea-video CLI (optional)',
    env.binaries.reaVideo.ok ? 'rea-video CLI ready' : 'not installed (only needed for Step 4 decomposition)'
  );

  if (env.pythonDetails.opencvFull) {
    record(
      'FAIL',
      'opencv-python conflict',
      `Conflicting opencv-python (${env.pythonDetails.opencvFull}) found`,
      'pip uninstall -y opencv-python && pip install "opencv-python-headless>=4.8,<5"'
    );
  } else {
    record('OK', 'opencv-python absent', 'no conflicting opencv-python package');
  }

  if (env.pythonDetails.opencvHeadless) {
    const parsed = parseSemverTuple(env.pythonDetails.opencvHeadless);
    const okVer = parsed && parsed[0] === 4 && parsed[1] >= 8;
    record(okVer ? 'OK' : 'WARN', 'opencv-python-headless', `v${env.pythonDetails.opencvHeadless}`);
  } else {
    record('INFO', 'opencv-python-headless', 'not installed (required only for rea-video[ocr])');
  }

  if (env.pythonDetails.reaVideo && env.pythonDetails.onnxruntime && env.pythonDetails.rapidocr) {
    record('OK', 'rea-video[ocr]', `rea-video=${env.pythonDetails.reaVideo} onnxruntime=${env.pythonDetails.onnxruntime}`);
  } else {
    record('INFO', 'rea-video[ocr]', 'not installed (optional: pip install "rea-video[ocr]")');
  }

  record(
    env.pythonDetails.edgeTts ? 'OK' : 'INFO',
    'edge-tts (optional)',
    env.pythonDetails.edgeTts ? `v${env.pythonDetails.edgeTts}` : 'not installed (optional: pip install edge-tts)'
  );

  // 3. Node Three.js / Vite / Playwright renderer stack
  const threeVer = env.npmPackages.three.version;
  if (threeVer === '0.186.0') {
    record('OK', 'three (npm)', `v${threeVer} (aligned with threejs-skills r186)`);
  } else if (threeVer) {
    record('WARN', 'three (npm)', `v${threeVer} (skills target 0.186.0)`, 'Run npm install to align three@0.186.0');
  } else {
    record('WARN', 'three (npm)', 'not installed', 'Run npm install');
  }

  record(
    env.npmPackages.vite.installed ? 'OK' : 'WARN',
    'vite (npm)',
    env.npmPackages.vite.installed ? `v${env.npmPackages.vite.version}` : 'not installed',
    env.npmPackages.vite.installed ? null : 'Run npm install'
  );

  record(
    env.nodePlaywrightChromium.ok ? 'OK' : 'WARN',
    'Node Playwright Chromium',
    env.nodePlaywrightChromium.detail,
    env.nodePlaywrightChromium.ok ? null : 'Run npx playwright install chromium'
  );

  record(
    env.pythonDetails.playwrightOk ? 'OK' : 'INFO',
    'Python Playwright Chromium',
    env.pythonDetails.playwrightOk ? env.pythonDetails.playwrightPath : 'not installed (optional: python -m playwright install chromium)'
  );

  // 4. Watch skill preflight
  record(
    env.watch.ok ? 'OK' : 'INFO',
    'watch skill preflight',
    env.watch.detail
  );

  // 5. Workspace, state, styles, and skills
  const requiredDirs = ['skills', 'scripts', 'styles', 'runs'];
  const missingDirs = requiredDirs.filter((rel) => !fs.existsSync(path.join(ROOT_DIR, rel)));
  record(
    missingDirs.length === 0 ? 'OK' : 'FAIL',
    'workspace directories',
    missingDirs.length === 0 ? requiredDirs.join(', ') : `missing: ${missingDirs.join(', ')}`
  );

  record(
    stateCheck.valid ? 'OK' : 'FAIL',
    'PIPELINE_STATE.json',
    stateCheck.valid
      ? `valid (step=${stateCheck.state.currentStep}, status=${stateCheck.state.status})`
      : stateCheck.errors[0],
    stateCheck.valid ? null : 'Run npm run state -- validate to inspect schema errors'
  );

  record(
    styleCheck.valid ? 'OK' : 'FAIL',
    'styles validation',
    styleCheck.valid
      ? `${styleCheck.styles.length} style JSON+MD pairs validated`
      : styleCheck.errors[0],
    styleCheck.valid ? null : 'Run npm run styles:check for details'
  );

  record(
    env.skills.ok ? 'OK' : 'FAIL',
    'installed skills',
    env.skills.ok
      ? `${env.skills.installed}/${env.skills.total} skill entry files found`
      : `missing ${env.skills.missing.length}: ${env.skills.missing.join(', ')}`,
    env.skills.ok ? null : 'Run npm run skills:install (after reviewing sources)'
  );

  // 6. Optional engines summary
  record(
    env.capabilities.hyperframes.ready ? 'OK' : 'INFO',
    'capability: hyperframes',
    env.capabilities.hyperframes.detail
  );
  record(
    env.capabilities.remotion.ready ? 'OK' : 'INFO',
    'capability: remotion',
    env.capabilities.remotion.detail
  );
  record(
    'INFO',
    'capability: google-flow',
    env.capabilities['google-flow'].detail
  );

  // Print report
  const namePad = Math.max(...results.map((r) => r.name.length), 26);
  for (const r of results) {
    const tag = `[${r.status}]`.padEnd(7);
    console.log(`${tag} ${r.name.padEnd(namePad)}  ${r.detail}`);
    if (r.fix && (r.status === 'FAIL' || r.status === 'WARN')) {
      console.log(`        Fix: ${r.fix}`);
    }
  }

  const fails = results.filter((r) => r.status === 'FAIL').length;
  const warns = results.filter((r) => r.status === 'WARN').length;
  const infos = results.filter((r) => r.status === 'INFO').length;
  const oks = results.length - fails - warns - infos;
  console.log(`\nSummary: ${oks} OK, ${infos} OPTIONAL/INFO, ${warns} WARN, ${fails} FAIL`);
  process.exitCode = fails > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(`[doctor] failed: ${firstLine(err.message)}`);
  process.exitCode = 1;
});
