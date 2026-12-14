import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectWorkspaceRoot } from './lib/workspace.mjs';
import {
  advanceStep,
  completeProject,
  createProject,
  initShots,
  pauseProject,
  readState,
  recordApproval,
  resetState,
  resumeProject,
  setAnimationTool,
  setStyle,
  updateShot,
  validateStateFile
} from './lib/state.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function printHelp() {
  console.log(`CreatorOS Pipeline State CLI

Usage:
  npm run state -- <command> [options]

Commands:
  validate                                Validate PIPELINE_STATE.json
  show [--json]                           Display current pipeline state
  new-project <slug>                      Initialize a new project inside runs/<slug>/
  advance <step>                          Advance sequentially to <step> (enforces gates)
  loop-style                              Loop from Step 6 back to Step 4 (resets step6_storyboard)
  approve <gateKey> --confirm-user-approval
  set-style <styleSlug>                   Set styleSlug (requires styles/<slug>.json)
  set-tool <google-flow|remotion|hyperframes|threejs>
  set-shots <count>                       Initialize shot-01..shot-XX entries
  shot <num> <status> [--notes "..."] [--confirm-user-approval]
  complete [--output <relpath>] --confirm-user-approval
  pause                                   Pause active project
  resume [slug]                           Resume paused or saved project
  reset --confirm-reset                   Reset PIPELINE_STATE.json to clean template`);
}

function getFlagValue(args, flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : null;
}

function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  if (!cmd || cmd === '-h' || cmd === '--help') {
    printHelp();
    process.exitCode = cmd ? 0 : 1;
    return;
  }

  const { rootDir } = detectWorkspaceRoot({ scriptDir: __dirname });
  const asJson = argv.includes('--json');

  if (cmd === 'validate') {
    const res = validateStateFile(rootDir);
    if (asJson) {
      console.log(JSON.stringify(res, null, 2));
    } else if (res.valid) {
      console.log(`[state] OK (${rootDir}/PIPELINE_STATE.json) — step ${res.state.currentStep}, status=${res.state.status}`);
      for (const w of res.warnings) console.warn(`[state] WARN: ${w}`);
    } else {
      console.error(`[state] INVALID:\n - ${res.errors.join('\n - ')}`);
    }
    process.exitCode = res.valid ? 0 : 1;
    return;
  }

  if (cmd === 'show') {
    const state = readState(rootDir);
    console.log(JSON.stringify(state, null, 2));
    return;
  }

  let updated;
  if (cmd === 'new-project') {
    updated = createProject(rootDir, argv[1]);
  } else if (cmd === 'advance') {
    updated = advanceStep(rootDir, Number(argv[1]));
  } else if (cmd === 'loop-style') {
    updated = advanceStep(rootDir, 4);
  } else if (cmd === 'approve') {
    updated = recordApproval(rootDir, argv[1], {
      confirmUserApproval: argv.includes('--confirm-user-approval')
    });
  } else if (cmd === 'set-style') {
    updated = setStyle(rootDir, argv[1]);
  } else if (cmd === 'set-tool') {
    updated = setAnimationTool(rootDir, argv[1]);
  } else if (cmd === 'set-shots') {
    updated = initShots(rootDir, argv[1]);
  } else if (cmd === 'shot') {
    updated = updateShot(rootDir, argv[1], argv[2], {
      notes: getFlagValue(argv, '--notes') || '',
      confirmUserApproval: argv.includes('--confirm-user-approval')
    });
  } else if (cmd === 'complete') {
    updated = completeProject(rootDir, {
      finalOutput: getFlagValue(argv, '--output'),
      confirmUserApproval: argv.includes('--confirm-user-approval')
    });
  } else if (cmd === 'pause') {
    updated = pauseProject(rootDir);
  } else if (cmd === 'resume') {
    updated = resumeProject(rootDir, argv[1] && !argv[1].startsWith('-') ? argv[1] : null);
  } else if (cmd === 'reset') {
    updated = resetState(rootDir, { confirmReset: argv.includes('--confirm-reset') });
  } else {
    throw new Error(`Unknown command "${cmd}". Run with --help for usage.`);
  }

  if (asJson) {
    console.log(JSON.stringify(updated, null, 2));
  } else {
    console.log(
      `[state] ${cmd} -> step=${updated.currentStep} status=${updated.status} ` +
      `project=${updated.projectSlug || 'none'} updatedAt=${updated.updatedAt}`
    );
  }
}

try {
  main();
} catch (err) {
  console.error(`[state] error: ${err.message}`);
  process.exitCode = 1;
}
