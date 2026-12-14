import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectWorkspaceRoot } from './lib/workspace.mjs';
import { validateStyles } from './lib/styles.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { rootDir } = detectWorkspaceRoot({ scriptDir: __dirname });
const asJson = process.argv.includes('--json');

const report = validateStyles(rootDir);

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const s of report.styles) {
    console.log(`[OK] ${s.slug}: ${s.jsonFile} <-> ${s.mdFile || 'MISSING .md'} (${s.fps}fps, ${s.bpm}bpm)`);
  }
  for (const w of report.warnings) console.warn(`[WARN] ${w}`);
  for (const e of report.errors) console.error(`[FAIL] ${e}`);
  console.log(
    `\nStyles summary: ${report.styles.length} styles, ${report.warnings.length} warnings, ${report.errors.length} errors`
  );
}

process.exitCode = report.valid ? 0 : 1;
