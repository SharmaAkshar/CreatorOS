import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectWorkspaceRoot, resolveProjectPaths } from './lib/workspace.mjs';
import { readState } from './lib/state.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const idx = argv.indexOf('--project');
  return {
    project: idx >= 0 && argv[idx + 1] ? argv[idx + 1] : '',
    force: argv.includes('--force'),
    help: argv.includes('-h') || argv.includes('--help')
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: npm run scene:init -- --project <slug> [--force]');
    return;
  }

  const { rootDir } = detectWorkspaceRoot({ scriptDir: __dirname });
  const state = readState(rootDir);
  const slug = opts.project || state.projectSlug;
  if (!slug) {
    throw new Error('Provide --project <slug> or initialize a project first with `npm run state -- new-project <slug>`.');
  }

  const paths = resolveProjectPaths(rootDir, slug);
  const templatePath = path.join(rootDir, 'src', 'scenes', 'template.js');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Missing reusable scene template at ${templatePath}`);
  }

  if (fs.existsSync(paths.sceneFile) && !opts.force) {
    console.log(`[scene:init] already exists, keeping: ${path.relative(rootDir, paths.sceneFile)} (pass --force to overwrite)`);
    return;
  }

  fs.mkdirSync(paths.sceneDir, { recursive: true });
  fs.copyFileSync(templatePath, paths.sceneFile);
  console.log(`[scene:init] created project scene -> ${path.relative(rootDir, paths.sceneFile)}`);
}

try {
  main();
} catch (err) {
  console.error(`[scene:init] error: ${err.message}`);
  process.exitCode = 1;
}
