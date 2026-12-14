import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertInsideWorkspace,
  detectPythonBinary,
  detectWorkspaceRoot,
  resolveProjectPaths,
  runTool
} from './lib/workspace.mjs';
import {
  advanceStep,
  createDefaultState,
  createProject,
  initShots,
  pauseProject,
  readState,
  recordApproval,
  resumeProject,
  setAnimationTool,
  setStyle,
  updateShot,
  validateState,
  validateStateFile,
  writeStateAtomic
} from './lib/state.mjs';
import { validateStyles } from './lib/styles.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { rootDir: ROOT_DIR } = detectWorkspaceRoot({ scriptDir: __dirname });

const results = [];

const argv = process.argv.slice(2);
const skipHyperframes = argv.includes('--skip-hyperframes');
const onlyHyperframes = argv.includes('--only-hyperframes');

async function runTest(id, name, fn) {
  if (onlyHyperframes && id !== 15) return;
  if (skipHyperframes && id === 15) return;
  const start = Date.now();
  try {
    const detail = await fn();
    const ms = Date.now() - start;
    results.push({ id, name, status: 'PASS', ms, detail: detail || '' });
    console.log(`[PASS] ${String(id).padStart(2, '0')}. ${name} (${ms}ms)${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    const ms = Date.now() - start;
    results.push({ id, name, status: 'FAIL', ms, detail: err.message });
    console.error(`[FAIL] ${String(id).padStart(2, '0')}. ${name} (${ms}ms) — ${err.message}`);
  }
}

function makeTempWorkspace({ includeNodeModules = false, includeSkills = false } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'creatoros-test-'));
  for (const file of ['AGENTS.md', 'package.json', 'PIPELINE_STATE.json']) {
    fs.copyFileSync(path.join(ROOT_DIR, file), path.join(tmp, file));
  }
  fs.cpSync(path.join(ROOT_DIR, 'config'), path.join(tmp, 'config'), { recursive: true });
  fs.cpSync(path.join(ROOT_DIR, 'scripts'), path.join(tmp, 'scripts'), { recursive: true });
  fs.cpSync(path.join(ROOT_DIR, 'styles'), path.join(tmp, 'styles'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'runs'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'skills'), { recursive: true });
  fs.cpSync(path.join(ROOT_DIR, 'skills', 'audio-director'), path.join(tmp, 'skills', 'audio-director'), { recursive: true });
  if (includeSkills) {
    fs.cpSync(path.join(ROOT_DIR, 'skills'), path.join(tmp, 'skills'), { recursive: true });
  }
  if (includeNodeModules) {
    const pkgVersions = { three: '0.186.0', vite: '6.4.6', playwright: '1.66.0' };
    for (const [pkg, version] of Object.entries(pkgVersions)) {
      const pkgDir = path.join(tmp, 'node_modules', pkg);
      fs.mkdirSync(pkgDir, { recursive: true });
      fs.writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify({ name: pkg, version }), 'utf8');
    }
  }
  return tmp;
}

function findCachedHyperframesBin() {
  const bases = [
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'npm-cache', '_npx'),
    path.join(os.homedir(), '.npm', '_npx')
  ].filter(Boolean);
  for (const base of bases) {
    if (!fs.existsSync(base)) continue;
    for (const entry of fs.readdirSync(base)) {
      const candidate = path.join(base, entry, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function ffprobeJson(filePath) {
  const res = runTool('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration,size',
    '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels',
    '-of', 'json',
    filePath
  ], { cwd: ROOT_DIR });
  assert.equal(res.status, 0, `ffprobe failed: ${res.stderr}`);
  return JSON.parse(res.stdout);
}

async function main() {
  console.log(`CreatorOS Verification Suite (${ROOT_DIR})\n`);

  // 1. Fresh-install simulation
  await runTest(1, 'Fresh-install simulation', () => {
    const tmp = makeTempWorkspace({ includeNodeModules: true, includeSkills: false });
    try {
      const step0Res = runTool(process.execPath, [path.join(tmp, 'scripts', 'step0.mjs'), '--json'], { cwd: tmp });
      assert.notEqual(step0Res.status, 0, 'step0 should exit non-zero when external skills are absent');
      const report = JSON.parse(step0Res.stdout);
      assert.equal(report.readyForPipeline, false);
      assert.equal(report.missingSkills.length, 24, `expected 24 missing skills, got ${report.missingSkills.length}`);

      const checkRes = runTool(process.execPath, [path.join(tmp, 'scripts', 'install-skills.mjs'), '--check'], { cwd: tmp });
      assert.notEqual(checkRes.status, 0, 'skills:check should fail on fresh workspace without skills');

      const installNoYes = runTool(process.execPath, [path.join(tmp, 'scripts', 'step0.mjs'), '--install-missing'], { cwd: tmp });
      assert.notEqual(installNoYes.status, 0, 'non-interactive install without --yes must require approval');
      return `detected ${report.missingSkills.length} missing skills; approval guard enforced`;
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 2. Existing-installation detection
  await runTest(2, 'Existing-installation detection', () => {
    const step0Res = runTool(process.execPath, [path.join(ROOT_DIR, 'scripts', 'step0.mjs'), '--json'], { cwd: ROOT_DIR });
    assert.equal(step0Res.status, 0, `step0 failed: ${step0Res.stderr || step0Res.stdout}`);
    const report = JSON.parse(step0Res.stdout);
    assert.equal(report.readyForPipeline, true);
    assert.equal(report.missingSkills.length, 0);
    assert.equal(report.missingNpm.length, 0);

    const checkRes = runTool(process.execPath, [path.join(ROOT_DIR, 'scripts', 'install-skills.mjs'), '--check'], { cwd: ROOT_DIR });
    assert.equal(checkRes.status, 0, 'skills:check should pass on installed workspace');
    return 'all core dependencies, npm packages, and 25 skill entries reused cleanly';
  });

  // 3. Missing-dependency recovery
  await runTest(3, 'Missing-dependency recovery', () => {
    const tmp = makeTempWorkspace({ includeNodeModules: true, includeSkills: true });
    try {
      const targetSkill = path.join(tmp, 'skills', 'shot-director');
      fs.rmSync(targetSkill, { recursive: true, force: true });

      const failCheck = runTool(
        process.execPath,
        [path.join(tmp, 'scripts', 'install-skills.mjs'), '--check', '--source', 'AustinZ21/cinematic-skills'],
        { cwd: tmp }
      );
      assert.notEqual(failCheck.status, 0);
      assert.match(failCheck.stdout, /MISSING AustinZ21\/cinematic-skills/);

      // Recover by restoring the missing skill pack
      fs.cpSync(path.join(ROOT_DIR, 'skills', 'shot-director'), targetSkill, { recursive: true });
      const recoveredCheck = runTool(
        process.execPath,
        [path.join(tmp, 'scripts', 'install-skills.mjs'), '--check', '--source', 'AustinZ21/cinematic-skills'],
        { cwd: tmp }
      );
      assert.equal(recoveredCheck.status, 0, 'recovery check should pass after restoring missing skill');
      return 'detected missing shot-director and recovered after restore';
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 4. Workspace-root detection
  await runTest(4, 'Workspace-root detection', () => {
    const fromRoot = detectWorkspaceRoot({ startDir: ROOT_DIR });
    assert.equal(fromRoot.rootDir, ROOT_DIR);
    assert.equal(fromRoot.nestedFromParent, false);

    const fromSubdir = detectWorkspaceRoot({ startDir: path.join(ROOT_DIR, 'scripts') });
    assert.equal(fromSubdir.rootDir, ROOT_DIR);

    const parentDir = path.dirname(ROOT_DIR);
    const fromParent = detectWorkspaceRoot({ startDir: parentDir });
    assert.equal(fromParent.rootDir, ROOT_DIR);
    assert.equal(fromParent.nestedFromParent, true);

    const badTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'creatoros-noworkspace-'));
    try {
      assert.throws(() => detectWorkspaceRoot({ startDir: badTmp }), /Could not locate CreatorOS workspace root/);
    } finally {
      fs.rmSync(badTmp, { recursive: true, force: true });
    }

    assert.throws(() => assertInsideWorkspace(ROOT_DIR, '../outside.txt', 'test'), /Workspace boundary violation/);
    return 'root, subdir, parent-kit auto-detection & boundary containment verified';
  });

  // 5. Skill availability verification
  await runTest(5, 'Skill availability verification', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'config', 'skill-dependencies.json'), 'utf8'));
    const allDirs = ['skills/audio-director', ...manifest.sources.flatMap((s) => s.skills.map((k) => k.destination))];
    assert.equal(allDirs.length, 25);
    for (const rel of allDirs) {
      assert.ok(fs.existsSync(path.join(ROOT_DIR, rel, 'SKILL.md')), `missing ${rel}/SKILL.md`);
    }
    for (const src of manifest.sources) {
      const receiptPath = path.join(ROOT_DIR, '.creatoros', 'dependencies', `${src.repository.replace('/', '--')}.json`);
      assert.ok(fs.existsSync(receiptPath), `missing receipt for ${src.repository}`);
      const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
      assert.equal(receipt.commit, src.testedCommit, `receipt commit mismatch for ${src.repository}`);
    }
    return '25 SKILL.md entries + 6 pinned upstream commit receipts verified';
  });

  // 6. Project creation
  await runTest(6, 'Project creation', () => {
    const tmp = makeTempWorkspace();
    try {
      const st = createProject(tmp, 'alpha-demo');
      assert.equal(st.projectSlug, 'alpha-demo');
      assert.equal(st.currentStep, 1);
      assert.equal(st.status, 'in_progress');
      const p = resolveProjectPaths(tmp, 'alpha-demo');
      for (const d of [p.runDir, p.referencesDir, p.storyboardDir, p.audioDir, p.shotsDir, p.clipsDir, p.editDir, p.outputDir]) {
        assert.ok(fs.existsSync(d), `missing project subdir ${d}`);
      }
      assert.ok(fs.existsSync(p.stateSnapshot), 'missing per-project state snapshot');
      return 'isolated runs/alpha-demo/ workspace and snapshot created';
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 7. Pipeline state validation
  await runTest(7, 'Pipeline state validation', () => {
    const clean = createDefaultState();
    assert.equal(validateState(clean).valid, true);

    const badStep = { ...createDefaultState(), currentStep: 99 };
    assert.equal(validateState(badStep).valid, false);

    const badSlug = { ...createDefaultState(), projectSlug: 'Bad Slug!' };
    assert.equal(validateState(badSlug).valid, false);

    const gateMismatch = { ...createDefaultState(), status: 'in_progress', projectSlug: 'ok-slug', currentStep: 4 };
    assert.equal(validateState(gateMismatch).valid, false);

    const tmp = makeTempWorkspace();
    try {
      fs.writeFileSync(path.join(tmp, 'PIPELINE_STATE.json'), '{broken json', 'utf8');
      assert.equal(validateStateFile(tmp).valid, false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    return 'valid, out-of-range, bad-slug, gate-mismatch, and corrupt-JSON checks passed';
  });

  // 8. Approval gate enforcement
  await runTest(8, 'Approval gate enforcement', () => {
    const tmp = makeTempWorkspace();
    try {
      createProject(tmp, 'gate-test');
      advanceStep(tmp, 2);
      // Cannot skip past unapproved Step 2
      assert.throws(() => advanceStep(tmp, 3), /Approval gate blocked/);
      // Cannot approve without explicit confirmation flag
      assert.throws(() => recordApproval(tmp, 'step2_script'), /without explicit user confirmation/);

      recordApproval(tmp, 'step2_script', { confirmUserApproval: true });
      advanceStep(tmp, 3);
      assert.throws(() => advanceStep(tmp, 4), /Approval gate blocked/);
      recordApproval(tmp, 'step3_reference', { confirmUserApproval: true });
      advanceStep(tmp, 4);
      setStyle(tmp, 'cyber-obsidian');
      advanceStep(tmp, 5);
      advanceStep(tmp, 6);

      // Approve storyboard then test Step 6 -> Step 4 style loop resets step6_storyboard
      recordApproval(tmp, 'step6_storyboard', { confirmUserApproval: true });
      const looped = advanceStep(tmp, 4);
      assert.equal(looped.currentStep, 4);
      assert.equal(looped.approvals.step6_storyboard, false);

      advanceStep(tmp, 5);
      advanceStep(tmp, 6);
      assert.throws(() => advanceStep(tmp, 7), /Approval gate blocked/);
      recordApproval(tmp, 'step6_storyboard', { confirmUserApproval: true });
      advanceStep(tmp, 7);
      recordApproval(tmp, 'step7_voiceover', { confirmUserApproval: true });
      advanceStep(tmp, 8);
      initShots(tmp, 2);
      recordApproval(tmp, 'step8_breakdown', { confirmUserApproval: true });
      advanceStep(tmp, 9);
      advanceStep(tmp, 10);
      setAnimationTool(tmp, 'threejs');
      recordApproval(tmp, 'step10_animationTool', { confirmUserApproval: true });
      advanceStep(tmp, 11);

      // Step 11 -> 12 blocked until Shot 01 approved, and Shot 02 blocked before Shot 01
      assert.throws(() => advanceStep(tmp, 12), /Shot 01 must be explicitly approved/);
      assert.throws(() => updateShot(tmp, 2, 'draft_ready'), /Per-shot gate violation/);
      updateShot(tmp, 1, 'draft_ready');
      assert.throws(() => updateShot(tmp, 1, 'approved'), /without explicit user approval/);
      updateShot(tmp, 1, 'approved', { confirmUserApproval: true });
      advanceStep(tmp, 12);

      // Step 12 -> 13 blocked until Shot 02 approved
      assert.throws(() => advanceStep(tmp, 13), /Approval gate blocked: Step 12 all-shots approval/);
      assert.throws(
        () => recordApproval(tmp, 'step12_allShots', { confirmUserApproval: true }),
        /one or more shots are not approved/
      );
      updateShot(tmp, 2, 'draft_ready');
      updateShot(tmp, 2, 'approved', { confirmUserApproval: true });
      recordApproval(tmp, 'step12_allShots', { confirmUserApproval: true });
      const step13 = advanceStep(tmp, 13);
      assert.equal(step13.currentStep, 13);
      return 'sequential steps, confirmation flags, Step 6->4 loop, and per-shot gates enforced';
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 9. Pause and resume
  await runTest(9, 'Pause and resume', () => {
    const tmp = makeTempWorkspace();
    try {
      createProject(tmp, 'proj-a');
      advanceStep(tmp, 2);
      recordApproval(tmp, 'step2_script', { confirmUserApproval: true });
      advanceStep(tmp, 3);
      pauseProject(tmp);
      assert.equal(readState(tmp).status, 'paused');

      createProject(tmp, 'proj-b');
      assert.equal(readState(tmp).projectSlug, 'proj-b');
      pauseProject(tmp);

      const resumed = resumeProject(tmp, 'proj-a');
      assert.equal(resumed.projectSlug, 'proj-a');
      assert.equal(resumed.currentStep, 3);
      assert.equal(resumed.status, 'awaiting_approval');
      return 'paused proj-a, switched to proj-b, resumed proj-a at Step 3';
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // 10. Project-relative output paths
  await runTest(10, 'Project-relative output paths', () => {
    assert.throws(() => resolveProjectPaths(ROOT_DIR, '../escape'), /Invalid projectSlug/);
    assert.throws(() => resolveProjectPaths(ROOT_DIR, 'con'), /reserved OS filename/);

    const py = detectPythonBinary(ROOT_DIR);
    assert.equal(py.found, true, 'Python 3.10+ required');
    const badAudio = runTool(
      py.cmd,
      [...py.baseArgs, path.join(ROOT_DIR, 'skills/audio-director/scripts/build_audio.py'), '--out-dir', '../escape', '--offline-vo'],
      { cwd: ROOT_DIR }
    );
    assert.notEqual(badAudio.status, 0, 'build_audio.py must reject paths outside workspace');

    const badRender = runTool(
      process.execPath,
      [path.join(ROOT_DIR, 'scripts/render.mjs'), '--out', '../escape.mp4', '--no-audio', '--duration', '1'],
      { cwd: ROOT_DIR }
    );
    assert.notEqual(badRender.status, 0, 'render.mjs must reject paths outside workspace');
    return 'slug validation and workspace escape guards verified across JS & Python';
  });

  // 11. Style guide validation
  await runTest(11, 'Style guide validation', () => {
    const report = validateStyles(ROOT_DIR);
    assert.equal(report.valid, true, `Style validation failed: ${report.errors.join('; ')}`);
    assert.equal(report.styles.length, 6);
    return `all ${report.styles.length} style JSON+MD pairs validated`;
  });

  // 12. Local audio generation
  const demoRunDir = path.join(ROOT_DIR, 'runs', 'demo-showcase');
  await runTest(12, 'Local audio generation', () => {
    const py = detectPythonBinary(ROOT_DIR);
    assert.equal(py.found, true);
    const res = runTool(
      py.cmd,
      [
        ...py.baseArgs,
        path.join(ROOT_DIR, 'skills/audio-director/scripts/build_audio.py'),
        '--project', 'demo-showcase',
        '--style', 'cyber-obsidian',
        '--duration', '5',
        '--offline-vo',
        '--cuts', '1.2,2.5,3.8'
      ],
      { cwd: ROOT_DIR }
    );
    assert.equal(res.status, 0, `build_audio.py failed: ${res.stderr || res.stdout}`);
    const mixPath = path.join(demoRunDir, 'audio', 'final_mix.wav');
    assert.ok(fs.existsSync(mixPath), 'missing runs/demo-showcase/audio/final_mix.wav');
    const info = ffprobeJson(mixPath);
    const dur = Number(info.format?.duration || 0);
    assert.ok(dur >= 4.8 && dur <= 5.2, `expected ~5.0s audio, got ${dur}s`);
    return `generated runs/demo-showcase/audio/final_mix.wav (${dur.toFixed(2)}s)`;
  });

  // 13. Minimal Vite render + custom resolution/fps/duration + per-project scene isolation
  const demoVideoPath = path.join(demoRunDir, 'output', 'final.mp4');
  await runTest(13, 'Minimal Vite render & per-project scene isolation', () => {
    const res5s = runTool(
      process.execPath,
      [
        path.join(ROOT_DIR, 'scripts/render.mjs'),
        '--project', 'demo-showcase',
        '--scene', 'demo',
        '--style', 'cyber-obsidian',
        '--width', '1080',
        '--height', '1920',
        '--fps', '30',
        '--duration', '5',
        '--title', 'CreatorOS v0.1.0-alpha',
        '--subtitle', 'Procedural 3D + Audio Verification',
        '--poster',
        '--sheet'
      ],
      { cwd: ROOT_DIR }
    );
    assert.equal(res5s.status, 0, `5s demo render failed: ${res5s.stderr || res5s.stdout}`);
    assert.ok(fs.existsSync(demoVideoPath), 'missing runs/demo-showcase/output/final.mp4');
    assert.ok(fs.existsSync(path.join(demoRunDir, 'output', 'final.poster.png')), 'missing poster PNG');
    assert.ok(fs.existsSync(path.join(demoRunDir, 'output', 'final.sheet.jpg')), 'missing contact sheet JPG');

    // Custom project scene & alternate resolution/fps/duration test
    const customSlug = 'demo-custom-temp';
    const customDir = path.join(ROOT_DIR, 'runs', customSlug);
    try {
      const scaffoldRes = runTool(
        process.execPath,
        [path.join(ROOT_DIR, 'scripts/scaffold-scene.mjs'), '--project', customSlug],
        { cwd: ROOT_DIR }
      );
      assert.equal(scaffoldRes.status, 0, `scene:init failed: ${scaffoldRes.stderr}`);
      const customOut = path.join(customDir, 'output', 'final.mp4');
      const resCustom = runTool(
        process.execPath,
        [
          path.join(ROOT_DIR, 'scripts/render.mjs'),
          '--project', customSlug,
          '--style', 'studio-porcelain',
          '--width', '640',
          '--height', '360',
          '--fps', '24',
          '--duration', '1',
          '--no-audio',
          '--title', 'CUSTOM TEMPLATE'
        ],
        { cwd: ROOT_DIR }
      );
      assert.equal(resCustom.status, 0, `custom scene render failed: ${resCustom.stderr || resCustom.stdout}`);
      const customInfo = ffprobeJson(customOut);
      const v = customInfo.streams.find((s) => s.codec_type === 'video');
      assert.equal(v.width, 640);
      assert.equal(v.height, 360);
      assert.equal(v.r_frame_rate, '24/1');
      return '5s 1080x1920@30fps demo + 1s 640x360@24fps isolated project template verified';
    } finally {
      fs.rmSync(customDir, { recursive: true, force: true });
    }
  });

  // 14. FFmpeg video & audio verification
  await runTest(14, 'FFmpeg video & audio verification', () => {
    const info = ffprobeJson(demoVideoPath);
    const v = info.streams.find((s) => s.codec_type === 'video');
    const a = info.streams.find((s) => s.codec_type === 'audio');
    const dur = Number(info.format?.duration || 0);
    assert.ok(v, 'video stream missing');
    assert.equal(v.codec_name, 'h264');
    assert.equal(v.width, 1080);
    assert.equal(v.height, 1920);
    assert.equal(v.r_frame_rate, '30/1');
    assert.ok(a, 'audio stream missing');
    assert.equal(a.codec_name, 'aac');
    assert.equal(Number(a.sample_rate), 48000);
    assert.equal(Number(a.channels), 2);
    assert.ok(dur >= 4.8 && dur <= 5.2, `expected ~5.0s duration, got ${dur}s`);
    return `h264 1080x1920@30fps + aac 48kHz 2ch, ${dur.toFixed(2)}s (${info.format.size} bytes)`;
  });

  // 15. HyperFrames local rendering smoke test
  await runTest(15, 'HyperFrames local rendering smoke test', () => {
    const hfBin = findCachedHyperframesBin();
    assert.ok(hfBin, 'cached hyperframes CLI binary not found in npm _npx cache');
    const hfTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'creatoros-hf-smoke-'));
    try {
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    html, body { margin: 0; width: 640px; height: 360px; overflow: hidden; background: #05070e; }
    #root { width: 640px; height: 360px; position: relative; display: flex; align-items: center; justify-content: center; background: #05070e; color: #f8fafc; font-family: sans-serif; }
    #box { width: 120px; height: 120px; background: #00e5ff; border-radius: 16px; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="smoke" data-start="0" data-duration="1" data-width="640" data-height="360" data-fps="24">
    <div class="clip" id="hero-clip" data-start="0" data-duration="1">
      <div id="box"></div>
    </div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const box = document.getElementById('box');
    window.__timelines.smoke = {
      _t: 0,
      duration() { return 1; },
      time(t) {
        if (t === undefined) return this._t;
        this._t = t;
        box.style.transform = 'translateX(' + (t * 80).toFixed(2) + 'px)';
      },
      seek(t) { this.time(t); },
      progress(p) { this.time((p || 0) * 1); },
      pause() { return this; }
    };
  </script>
</body>
</html>
`;
      fs.writeFileSync(path.join(hfTmp, 'index.html'), html, 'utf8');
      const outMp4 = path.join(hfTmp, 'hf-smoke.mp4');
      const renderRes = runTool(
        process.execPath,
        [hfBin, 'render', '--quality', 'draft', '--no-browser-gpu', '--workers', '1', '--no-wait', '-o', outMp4],
        { cwd: hfTmp }
      );
      assert.equal(renderRes.status, 0, `hyperframes render failed:\n${renderRes.stderr || renderRes.stdout}`);
      assert.ok(fs.existsSync(outMp4), 'hyperframes smoke MP4 not created');
      const info = ffprobeJson(outMp4);
      const v = info.streams.find((s) => s.codec_type === 'video');
      assert.equal(v.codec_name, 'h264');
      assert.equal(v.width, 640);
      assert.equal(v.height, 360);
      return `hyperframes render -> h264 640x360 (${Number(info.format.duration).toFixed(2)}s)`;
    } finally {
      fs.rmSync(hfTmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
    }
  });

  // 16. Git exclusion verification
  await runTest(16, 'Git exclusion of credentials, downloaded skills, and generated media', () => {
    const ignoredSamples = [
      '.env',
      'skills/hyperframes',
      '.creatoros/dependencies',
      'node_modules',
      'runs/demo-showcase/output/final.mp4',
      'runs/demo-showcase/audio/final_mix.wav',
      'sample.mp3'
    ];
    for (const p of ignoredSamples) {
      const res = runTool('git', ['check-ignore', p], { cwd: ROOT_DIR });
      assert.equal(res.status, 0, `expected "${p}" to be git-ignored`);
    }
    const tracked = runTool('git', ['ls-files'], { cwd: ROOT_DIR });
    assert.equal(tracked.status, 0);
    const lines = tracked.stdout.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      assert.ok(!/^\.env($|\.)/.test(line) || line === '.env.example', `secret file tracked: ${line}`);
      assert.ok(!/^skills\/(?!audio-director\/)/.test(line), `external skill tracked: ${line}`);
      assert.ok(!/\.(mp4|mov|mkv|wav|mp3)$/i.test(line), `media file tracked: ${line}`);
    }
    return 'all ignored patterns and tracked-file checks clean';
  });

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nTest Summary: ${passed}/${results.length} passed, ${failed} failed.`);
  process.exitCode = failed > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error('[test-suite] fatal:', err);
  process.exitCode = 1;
});
