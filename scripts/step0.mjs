import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { detectWorkspaceRoot, runTool } from './lib/workspace.mjs';
import { validateStateFile } from './lib/state.mjs';
import { inspectEnvironment } from './lib/capabilities.mjs';
import { validateStyles } from './lib/styles.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  return {
    json: argv.includes('--json'),
    installMissing: argv.includes('--install-missing'),
    yes: argv.includes('--yes'),
    help: argv.includes('-h') || argv.includes('--help'),
    capability: (() => {
      const idx = argv.indexOf('--capability');
      return idx >= 0 && argv[idx + 1] ? argv[idx + 1] : null;
    })()
  };
}

function printHelp() {
  console.log(`CreatorOS Step 0 — Environment Preparation

Usage:
  npm run step0 [-- [options]]

Options:
  --install-missing     Install only missing npm packages or local skill packs (asks approval)
  --yes                 Non-interactive approval for --install-missing (after reviewing sources)
  --capability <name>   Focus installation/check on one capability group
  --json                Emit machine-readable report
  -h, --help            Show help`);
}

async function promptApproval(question) {
  if (!process.stdin.isTTY) {
    throw new Error('User approval required before installing missing software or external skills. Re-run interactively or pass --yes after user approval.');
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`${question} [y/N] `);
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const ws = detectWorkspaceRoot({ scriptDir: __dirname });
  const rootDir = ws.rootDir;
  const stateCheck = validateStateFile(rootDir);
  const styleCheck = validateStyles(rootDir);
  let env = await inspectEnvironment(rootDir);

  const summarizeMissing = (e) => ({
    npm: Object.entries(e.npmPackages)
      .filter(([name, info]) => name !== 'ffmpeg-static' && !info.installed)
      .map(([name]) => name),
    skills: e.skills.missing,
    coreTools: [
      ...(!e.binaries.node.ok ? ['node>=20'] : []),
      ...(!e.binaries.npm.ok ? ['npm'] : []),
      ...(!e.binaries.git.ok ? ['git'] : []),
      ...(!e.binaries.ffmpeg.ok && !e.npmPackages['ffmpeg-static'].installed ? ['ffmpeg'] : []),
      ...(!e.binaries.ffprobe.ok ? ['ffprobe'] : [])
    ]
  });

  let missing = summarizeMissing(env);
  let missingNpm = missing.npm;
  let missingSkills = missing.skills;
  let missingCoreTools = missing.coreTools;

  const installActions = [];
  if (missingNpm.length > 0) {
    installActions.push(`npm install (missing Node packages: ${missingNpm.join(', ')})`);
  }
  if (missingSkills.length > 0) {
    installActions.push(`install ${missingSkills.length} missing local skill entries from config/skill-dependencies.json`);
  }

  if (opts.installMissing && installActions.length > 0) {
    if (!opts.json) {
      console.log('Step 0 detected missing installable local dependencies:');
      for (const action of installActions) console.log(`  - ${action}`);
    }
    const approved = opts.yes || await promptApproval('Approve installing ONLY these missing dependencies?');
    if (!approved) {
      console.error('[step0] Installation cancelled by user.');
      process.exitCode = 1;
      return;
    }

    if (missingNpm.length > 0) {
      console.log('[step0] [1/2] Installing missing npm packages...');
      const npmRes = runTool('npm', ['install'], { cwd: rootDir, stdio: 'inherit' });
      if (npmRes.status !== 0) {
        throw new Error(`npm install failed (exit ${npmRes.status}). Check network/npm permissions and retry.`);
      }
    } else {
      console.log('[step0] [1/2] Node packages already installed — reusing existing node_modules.');
    }

    if (missingSkills.length > 0) {
      console.log('[step0] [2/2] Installing missing external skill packs...');
      const skillArgs = [path.join(rootDir, 'scripts', 'install-skills.mjs'), '--yes'];
      if (opts.capability) skillArgs.push('--capability', opts.capability);
      const skillRes = runTool(process.execPath, skillArgs, { cwd: rootDir, stdio: 'inherit' });
      if (skillRes.status !== 0) {
        throw new Error(`Skill installation failed (exit ${skillRes.status}).`);
      }
    } else {
      console.log('[step0] [2/2] External skills already installed — reusing existing skills.');
    }

    env = await inspectEnvironment(rootDir);
    missing = summarizeMissing(env);
    missingNpm = missing.npm;
    missingSkills = missing.skills;
    missingCoreTools = missing.coreTools;
  }

  const readyForPipeline =
    missingCoreTools.length === 0 &&
    stateCheck.valid &&
    env.skills.ok;

  const report = {
    workspace: {
      rootDir,
      detectedFrom: ws.detectedFrom,
      nestedFromParent: ws.nestedFromParent
    },
    pipelineState: {
      valid: stateCheck.valid,
      currentStep: stateCheck.state?.currentStep ?? null,
      status: stateCheck.state?.status ?? null,
      projectSlug: stateCheck.state?.projectSlug ?? null,
      errors: stateCheck.errors,
      warnings: stateCheck.warnings
    },
    styles: {
      valid: styleCheck.valid,
      count: styleCheck.styles.length,
      errors: styleCheck.errors
    },
    missingCoreTools,
    missingNpm,
    missingSkills,
    capabilities: env.capabilities,
    readyForPipeline
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = readyForPipeline ? 0 : 1;
    return;
  }

  console.log(`CreatorOS Step 0 — Environment Preparation`);
  console.log(`Workspace root : ${rootDir}${ws.nestedFromParent ? ' (auto-detected inside parent kit directory)' : ''}`);
  console.log(
    `Pipeline state : ${stateCheck.valid ? 'VALID' : 'INVALID'} ` +
    `(step=${report.pipelineState.currentStep}, status=${report.pipelineState.status}, project=${report.pipelineState.projectSlug || 'none'})`
  );
  console.log(`Style guides   : ${styleCheck.valid ? `OK (${styleCheck.styles.length} styles)` : `FAIL (${styleCheck.errors.length} issues)`}`);
  console.log(`Local skills   : ${env.skills.installed}/${env.skills.total} installed`);
  console.log('');
  console.log('Capabilities (optional capabilities do NOT block core pipeline execution):');
  for (const [id, cap] of Object.entries(env.capabilities)) {
    const tag = cap.ready ? '[READY]   ' : cap.required ? '[MISSING] ' : '[OPTIONAL]';
    console.log(`  ${tag} ${id.padEnd(20)} ${cap.detail}`);
  }

  if (missingCoreTools.length > 0) {
    console.error(`\n[FAIL] Missing mandatory core binaries: ${missingCoreTools.join(', ')}. See DEPENDENCIES.md.`);
  }
  if (!stateCheck.valid) {
    console.error(`\n[FAIL] PIPELINE_STATE.json validation failed:\n - ${stateCheck.errors.join('\n - ')}`);
  }
  if (missingNpm.length > 0 || missingSkills.length > 0) {
    console.log('\nMissing local installable items:');
    if (missingNpm.length) console.log(`  - npm packages: ${missingNpm.join(', ')}`);
    if (missingSkills.length) console.log(`  - skills (${missingSkills.length}): ${missingSkills.join(', ')}`);
    console.log('Run `npm run step0 -- --install-missing` after obtaining user approval.');
  } else {
    console.log('\n[OK] Step 0 complete — existing core dependencies and local skills verified and reused.');
  }

  process.exitCode = readyForPipeline ? 0 : 1;
}

main().catch((err) => {
  console.error(`[step0] failed: ${err.message}`);
  process.exitCode = 1;
});
