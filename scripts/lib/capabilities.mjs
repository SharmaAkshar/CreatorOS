import fs from 'node:fs';
import path from 'node:path';
import {
  detectPythonBinary,
  firstLine,
  runTool
} from './workspace.mjs';

export function parseSemverTuple(versionText) {
  const match = String(versionText || '').match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3] || 0)];
}

export function gteVersion(tuple, minTuple) {
  if (!tuple) return false;
  for (let i = 0; i < 3; i++) {
    const a = tuple[i] || 0;
    const b = minTuple[i] || 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return true;
}

export function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function readDotEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (val) out[key] = val;
  }
  return out;
}

export function getEnvStatus(rootDir, keys) {
  const dotEnv = readDotEnvFile(path.join(rootDir, '.env'));
  const status = {};
  for (const key of keys) {
    status[key] = Boolean(process.env[key] || dotEnv[key]);
  }
  return status;
}

export function checkSkillManifest(rootDir) {
  const manifestPath = path.join(rootDir, 'config', 'skill-dependencies.json');
  if (!fs.existsSync(manifestPath)) {
    return { ok: false, total: 0, installed: 0, missing: ['config/skill-dependencies.json'], groups: [] };
  }
  const manifest = loadJson(manifestPath);
  const groups = [];
  const missing = [];
  let total = 0;
  let installed = 0;

  for (const source of manifest.sources || []) {
    const groupMissing = [];
    for (const skill of source.skills || []) {
      total++;
      const entry = path.join(rootDir, skill.destination, 'SKILL.md');
      if (fs.existsSync(entry)) {
        installed++;
      } else {
        groupMissing.push(skill.destination);
        missing.push(skill.destination);
      }
    }
    groups.push({
      repository: source.repository,
      capability: source.capability || 'core',
      testedCommit: source.testedCommit || null,
      total: (source.skills || []).length,
      missing: groupMissing,
      ok: groupMissing.length === 0
    });
  }

  // Local fallback skill
  total++;
  if (fs.existsSync(path.join(rootDir, 'skills', 'audio-director', 'SKILL.md'))) {
    installed++;
  } else {
    missing.push('skills/audio-director');
  }

  return {
    ok: missing.length === 0,
    total,
    installed,
    missing,
    groups
  };
}

/**
 * Inspects system tools, npm packages, Python packages, skills, and all 11 capability groups.
 */
export async function inspectEnvironment(rootDir) {
  const py = detectPythonBinary(rootDir);

  const checkBin = (cmd, args) => {
    const res = runTool(cmd, args, { cwd: rootDir });
    return {
      ok: res.status === 0,
      detail: res.status === 0 ? firstLine(res.stdout || res.stderr) : firstLine(res.stderr || res.stdout || res.error?.message)
    };
  };

  const nodeVer = process.version;
  const nodeTuple = parseSemverTuple(nodeVer);
  const npmCheck = checkBin('npm', ['-v']);
  const gitCheck = checkBin('git', ['--version']);
  const ffmpegCheck = checkBin('ffmpeg', ['-version']);
  const ffprobeCheck = checkBin('ffprobe', ['-version']);
  const ytdlpCheck = checkBin('yt-dlp', ['--version']);
  const reaCliCheck = checkBin('rea-video', ['--help']);
  const remotionCheck = checkBin('remotion', ['--version']);
  const heygenCheck = checkBin('heygen', ['--version']);
  const dockerCheck = checkBin('docker', ['--version']);

  // Node modules checks
  const readNpmPkg = (pkgName) => {
    const pkgPath = path.join(rootDir, 'node_modules', pkgName, 'package.json');
    if (!fs.existsSync(pkgPath)) return { installed: false, version: null };
    try {
      const j = loadJson(pkgPath);
      return { installed: true, version: j.version || null };
    } catch {
      return { installed: false, version: null };
    }
  };

  const npmPackages = {
    three: readNpmPkg('three'),
    vite: readNpmPkg('vite'),
    playwright: readNpmPkg('playwright'),
    'ffmpeg-static': readNpmPkg('ffmpeg-static')
  };

  // Node Playwright Chromium check
  let nodePlaywrightChromium = { ok: false, path: null, detail: 'playwright not installed' };
  if (npmPackages.playwright.installed) {
    const npRes = runTool(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        'import { chromium } from "playwright"; import fs from "node:fs"; const p = chromium.executablePath(); console.log(JSON.stringify({ path: p, exists: fs.existsSync(p) }));'
      ],
      { cwd: rootDir }
    );
    if (npRes.status === 0) {
      try {
        const info = JSON.parse(firstLine(npRes.stdout));
        nodePlaywrightChromium = {
          ok: Boolean(info.exists),
          path: info.path,
          detail: info.exists ? info.path : `executable missing at ${info.path}`
        };
      } catch (err) {
        nodePlaywrightChromium = { ok: false, path: null, detail: err.message };
      }
    } else {
      nodePlaywrightChromium = { ok: false, path: null, detail: firstLine(npRes.stderr || npRes.stdout) };
    }
  }

  // Python environment probes (single invocation for speed)
  let pyDetails = {
    edgeTts: null,
    reaVideo: null,
    opencvHeadless: null,
    opencvFull: null,
    onnxruntime: null,
    rapidocr: null,
    playwrightOk: false,
    playwrightPath: null
  };
  if (py.found) {
    const pyScript = [
      'import importlib.metadata as md, json, os',
      'def ver(name):',
      '  try: return md.version(name)',
      '  except Exception: return None',
      'pw_ok, pw_path = False, None',
      'try:',
      '  from playwright.sync_api import sync_playwright',
      '  with sync_playwright() as p:',
      '    pw_path = p.chromium.executable_path',
      '    pw_ok = bool(pw_path and os.path.exists(pw_path))',
      'except Exception as e:',
      '  pw_path = str(e)',
      'print(json.dumps({',
      '  "edgeTts": ver("edge-tts"),',
      '  "reaVideo": ver("rea-video"),',
      '  "opencvHeadless": ver("opencv-python-headless"),',
      '  "opencvFull": ver("opencv-python"),',
      '  "onnxruntime": ver("onnxruntime"),',
      '  "rapidocr": ver("rapidocr-onnxruntime"),',
      '  "playwrightOk": pw_ok,',
      '  "playwrightPath": pw_path',
      '}))'
    ].join('\n');
    const pyRes = runTool(py.cmd, [...py.baseArgs, '-c', pyScript], { cwd: rootDir });
    if (pyRes.status === 0) {
      try {
        pyDetails = JSON.parse(firstLine(pyRes.stdout));
      } catch {
        // leave defaults
      }
    }
  }

  // Watch preflight
  const watchSetupScript = path.join(rootDir, 'skills', 'watch', 'scripts', 'setup.py');
  let watchCheck = { ok: false, firstRun: true, engine: 'local', backendReady: false, detail: 'watch skill not installed' };
  if (py.found && fs.existsSync(watchSetupScript)) {
    const wRes = runTool(py.cmd, [...py.baseArgs, watchSetupScript, '--json'], { cwd: rootDir });
    if (wRes.status === 0) {
      try {
        const wJson = JSON.parse(wRes.stdout);
        watchCheck = {
          ok: Boolean(wJson.can_proceed),
          firstRun: Boolean(wJson.first_run),
          engine: wJson.engine || 'local',
          backendReady: Boolean(wJson.backend_ready),
          detail: `engine=${wJson.engine}, setup_complete=${wJson.setup_complete}, backend_ready=${wJson.backend_ready}`
        };
      } catch {
        watchCheck = { ok: true, firstRun: true, engine: 'local', backendReady: false, detail: 'setup.py --json returned non-JSON' };
      }
    } else {
      watchCheck = { ok: false, firstRun: true, engine: 'local', backendReady: false, detail: firstLine(wRes.stderr || wRes.stdout) };
    }
  }

  // HyperFrames cached / npx availability
  const hfAuthExists = fs.existsSync(path.join(process.env.USERPROFILE || process.env.HOME || '', '.hyperframes', 'config.json'));
  const skillsStatus = checkSkillManifest(rootDir);
  const envKeys = getEnvStatus(rootDir, [
    'GEMINI_API_KEY',
    'GROQ_API_KEY',
    'OPENAI_API_KEY',
    'ELEVENLABS_API_KEY',
    'FREESOUND_API_KEY',
    'HEYGEN_API_KEY',
    'HEYGEN_API_BASE'
  ]);

  const ffmpegReady = ffmpegCheck.ok || Boolean(npmPackages['ffmpeg-static'].installed);
  const coreReady =
    gteVersion(nodeTuple, [20, 0, 0]) &&
    npmCheck.ok &&
    gitCheck.ok &&
    ffmpegReady &&
    ffprobeCheck.ok &&
    fs.existsSync(path.join(rootDir, 'skills', 'audio-director', 'SKILL.md'));

  const skillsExist = (list) => list.every((rel) => fs.existsSync(path.join(rootDir, rel, 'SKILL.md')));

  const capabilities = {
    core: {
      ready: coreReady,
      required: true,
      detail: coreReady ? 'All mandatory Core CreatorOS tools present' : 'Missing mandatory Core CreatorOS prerequisites'
    },
    'google-flow': {
      ready: true,
      required: false,
      external: true,
      detail: 'Browser-based external engine (requires user Google account & Flow access at Step 10)'
    },
    hyperframes: {
      ready:
        gteVersion(nodeTuple, [22, 19, 0]) &&
        ffmpegReady &&
        ffprobeCheck.ok &&
        skillsExist([
          'skills/hyperframes',
          'skills/hyperframes-cli',
          'skills/hyperframes-registry',
          'skills/media-use',
          'skills/remotion-to-hyperframes'
        ]),
      required: false,
      detail: skillsExist(['skills/hyperframes'])
        ? 'HyperFrames skills installed; CLI runs via skills/hyperframes/scripts/plugin-cli.mjs'
        : 'HyperFrames skill files not installed'
    },
    'hyperframes-pro': {
      ready: skillsExist(['skills/style-sampling', 'skills/reverse-any-video']) && (hfAuthExists || envKeys.HEYGEN_API_KEY),
      required: false,
      detail: 'Requires HyperFrames Pro sign-in (`npx hyperframes auth status`) for template remixing & reverse-any-video'
    },
    remotion: {
      ready: remotionCheck.ok,
      required: false,
      detail: remotionCheck.ok ? `Remotion CLI available (${remotionCheck.detail})` : 'Optional external Remotion CLI not installed (porting skill available)'
    },
    threejs: {
      ready:
        npmPackages.three.installed &&
        npmPackages.vite.installed &&
        npmPackages.playwright.installed &&
        nodePlaywrightChromium.ok &&
        skillsExist(['skills/threejs-skills/threejs-fundamentals', 'skills/webapp-testing']),
      required: false,
      detail:
        npmPackages.three.installed && nodePlaywrightChromium.ok
          ? `three@${npmPackages.three.version}, vite@${npmPackages.vite.version}, playwright@${npmPackages.playwright.version} + Chromium ready`
          : 'Missing npm packages or Playwright Chromium for local Vite/Three.js rendering'
    },
    'video-analysis': {
      ready:
        py.found &&
        ytdlpCheck.ok &&
        reaCliCheck.ok &&
        Boolean(pyDetails.opencvHeadless) &&
        !pyDetails.opencvFull &&
        Boolean(pyDetails.onnxruntime) &&
        Boolean(pyDetails.rapidocr) &&
        skillsExist(['skills/rea-video', 'skills/watch', 'skills/shot-director']),
      required: false,
      detail:
        reaCliCheck.ok && ytdlpCheck.ok
          ? `rea-video ${pyDetails.reaVideo || 'ready'}, yt-dlp ${ytdlpCheck.detail}, watch ${watchCheck.ok ? 'ready' : 'incomplete'}`
          : 'Missing Python video-analysis tools (yt-dlp or rea-video[ocr])'
    },
    'local-transcription': {
      ready: watchCheck.backendReady,
      required: false,
      detail: watchCheck.backendReady ? 'Local Whisper backend ready' : 'Optional offline WhisperX / whisper-cpp not configured'
    },
    'cloud-transcription': {
      ready: envKeys.GROQ_API_KEY || envKeys.OPENAI_API_KEY,
      required: false,
      detail:
        envKeys.GROQ_API_KEY || envKeys.OPENAI_API_KEY
          ? 'Cloud Whisper API key configured'
          : 'Optional GROQ_API_KEY / OPENAI_API_KEY not set'
    },
    'local-audio': {
      ready:
        py.found &&
        ffmpegReady &&
        ffprobeCheck.ok &&
        fs.existsSync(path.join(rootDir, 'skills', 'audio-director', 'scripts', 'build_audio.py')),
      required: false,
      detail: 'audio-director procedural audio bed & FFmpeg loudnorm ready'
    },
    'cloud-audio': {
      ready: Boolean(pyDetails.edgeTts) || envKeys.ELEVENLABS_API_KEY,
      required: false,
      detail: pyDetails.edgeTts
        ? `edge-tts v${pyDetails.edgeTts} available (requires user approval before online synthesis)`
        : 'Optional edge-tts / ElevenLabs not configured'
    }
  };

  return {
    rootDir,
    platform: process.platform,
    python: py,
    binaries: {
      node: { ok: gteVersion(nodeTuple, [20, 0, 0]), version: nodeVer },
      npm: npmCheck,
      git: gitCheck,
      ffmpeg: ffmpegCheck,
      ffprobe: ffprobeCheck,
      ytdlp: ytdlpCheck,
      reaVideo: reaCliCheck,
      remotion: remotionCheck,
      heygen: heygenCheck,
      docker: dockerCheck
    },
    npmPackages,
    nodePlaywrightChromium,
    pythonDetails: pyDetails,
    watch: watchCheck,
    skills: skillsStatus,
    envKeys,
    capabilities
  };
}
