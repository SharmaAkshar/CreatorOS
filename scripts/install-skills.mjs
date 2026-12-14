import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { detectWorkspaceRoot, runTool } from './lib/workspace.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { rootDir: root } = detectWorkspaceRoot({ scriptDir: __dirname });
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'config', 'skill-dependencies.json'), 'utf8'));

const args = process.argv.slice(2);
const check = args.includes('--check');
const yes = args.includes('--yes');
const latest = args.includes('--latest');
const asJson = args.includes('--json');

function flagVal(flag) {
  const idx = args.indexOf(flag);
  if (idx < 0) return null;
  if (!args[idx + 1] || args[idx + 1].startsWith('-')) throw new Error(`${flag} requires a value`);
  return args[idx + 1];
}

const group = flagVal('--source');
const capFilter = flagVal('--capability');

let sources = manifest.sources;
if (group) {
  sources = sources.filter((s) => s.repository.toLowerCase() === group.toLowerCase());
  if (!sources.length) throw new Error(`Unknown source: ${group}`);
}
if (capFilter) {
  sources = sources.filter((s) => (s.capability || 'core').toLowerCase() === capFilter.toLowerCase());
  if (!sources.length) throw new Error(`No skill sources matched capability: ${capFilter}`);
}

function git(gitArgs, cwd = root) {
  const res = runTool('git', gitArgs, { cwd });
  if (res.error || res.status !== 0) {
    throw new Error(res.error?.message || res.stderr?.trim() || `git exited ${res.status}`);
  }
  return (res.stdout || '').trim();
}

const skillExists = (s) => fs.existsSync(path.join(root, s.destination, 'SKILL.md'));

function report() {
  let missing = 0;
  const rows = [];
  for (const source of sources) {
    const absent = source.skills.filter((s) => !skillExists(s));
    missing += absent.length;
    rows.push({
      repository: source.repository,
      capability: source.capability || 'core',
      testedCommit: source.testedCommit || null,
      total: source.skills.length,
      missing: absent.map((s) => s.destination),
      ok: absent.length === 0
    });
    if (!asJson) {
      console.log(
        `${absent.length ? 'MISSING' : 'OK'} ${source.repository}: ` +
        `${absent.length ? absent.map((s) => s.destination).join(', ') : `${source.skills.length} skill entries`}`
      );
    }
  }
  if (asJson) {
    console.log(JSON.stringify({ ok: missing === 0, missing, sources: rows }, null, 2));
  }
  return missing;
}

function clonePinnedRepo(repoUrl, targetDir, { ref = null, testedCommit = null } = {}) {
  const temp = `${targetDir}.partial-${process.pid}`;
  try {
    if (!latest && testedCommit) {
      fs.mkdirSync(temp, { recursive: true });
      git(['init'], temp);
      git(['remote', 'add', 'origin', repoUrl], temp);
      try {
        git(['-c', 'core.longpaths=true', 'fetch', '--depth', '1', 'origin', testedCommit], temp);
        git(['-c', 'core.longpaths=true', 'checkout', '--detach', 'FETCH_HEAD'], temp);
      } catch {
        // Fallback if shallow fetch by commit SHA is disallowed by remote
        fs.rmSync(temp, { recursive: true, force: true });
        git(['-c', 'core.longpaths=true', 'clone', ...(ref ? ['--branch', ref] : []), repoUrl, temp]);
        git(['-c', 'core.longpaths=true', 'checkout', '--detach', testedCommit], temp);
      }
    } else {
      git(['-c', 'core.longpaths=true', 'clone', '--depth', '1', '--no-tags', ...(ref ? ['--branch', ref] : []), repoUrl, temp]);
    }
    fs.renameSync(temp, targetDir);
  } finally {
    if (fs.existsSync(temp)) fs.rmSync(temp, { recursive: true, force: true });
  }
}

async function main() {
  if (check) {
    process.exitCode = report() ? 1 : 0;
    return;
  }

  console.log('CreatorOS local dependency installation (no upstream code will be executed).');
  for (const s of sources) {
    const revLabel = !latest && s.testedCommit ? `pinned ${s.testedCommit.slice(0, 10)}` : (s.ref || 'upstream default branch');
    console.log(`  https://github.com/${s.repository} — ${s.license} — ${revLabel} [${s.capability || 'core'}]`);
  }
  console.log('Downloaded files and upstream notices remain local and ignored by Git. Review code before running it.');

  const pendingSources = sources.filter((s) => s.skills.some((k) => !skillExists(k)));
  if (!pendingSources.length) {
    console.log('\nAll requested skill packs are already installed locally — nothing to download.');
    process.exitCode = report() ? 1 : 0;
    return;
  }

  if (!yes) {
    if (!process.stdin.isTTY) {
      throw new Error('Interactive approval required, or use --yes after user approval.');
    }
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question('Install ONLY missing skill files from these sources? [y/N] ');
    rl.close();
    if (!/^y(es)?$/i.test(answer.trim())) {
      console.log('Cancelled.');
      process.exitCode = 1;
      return;
    }
  }

  git(['--version']);
  const cache = path.join(root, '.creatoros', 'dependencies');
  fs.mkdirSync(cache, { recursive: true });

  for (let idx = 0; idx < sources.length; idx++) {
    const source = sources[idx];
    const missing = source.skills.filter((s) => !skillExists(s));
    if (!missing.length) {
      console.log(`[${idx + 1}/${sources.length}] ${source.repository}: already installed (skipping)`);
      continue;
    }

    const key = source.repository.replace('/', '--');
    const repo = path.join(cache, key);
    const repoUrl = `https://github.com/${source.repository}.git`;

    if (!fs.existsSync(repo)) {
      console.log(`[${idx + 1}/${sources.length}] Fetching ${source.repository}...`);
      clonePinnedRepo(repoUrl, repo, { ref: source.ref, testedCommit: source.testedCommit });
    } else {
      console.log(`[${idx + 1}/${sources.length}] Reusing cached checkout ${key}...`);
    }

    if (git(['config', '--local', '--get', 'remote.origin.url'], repo) !== repoUrl) {
      throw new Error(`Unexpected origin in ${repo}. Move it aside and retry.`);
    }
    const commit = git(['rev-parse', 'HEAD'], repo);

    // Validate all required source paths before copying anything from this group.
    for (const s of missing) {
      if (!fs.existsSync(path.join(repo, s.source, 'SKILL.md'))) {
        throw new Error(`Upstream layout changed: ${source.repository}/${s.source}. See DEPENDENCIES.md.`);
      }
      if (fs.existsSync(path.join(root, s.destination))) {
        throw new Error(`Will not overwrite incomplete ${s.destination}. Move that folder aside and rerun.`);
      }
    }

    for (const s of missing) {
      const dest = path.join(root, s.destination);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = `${dest}.partial-${process.pid}`;
      try {
        fs.cpSync(path.join(repo, s.source), tmp, {
          recursive: true,
          errorOnExist: true,
          force: false,
          verbatimSymlinks: true
        });
        fs.renameSync(tmp, dest);
      } finally {
        if (fs.existsSync(tmp)) fs.rmSync(tmp, { recursive: true, force: true });
      }
    }

    fs.writeFileSync(
      path.join(cache, `${key}.json`),
      JSON.stringify(
        {
          repository: source.repository,
          commit,
          testedCommit: source.testedCommit || null,
          installedAt: new Date().toISOString(),
          skills: source.skills.map((s) => s.destination)
        },
        null,
        2
      ) + '\n'
    );
    console.log(`[${idx + 1}/${sources.length}] Installed ${missing.length} skill(s) from ${source.repository} @ ${commit.slice(0, 10)}`);
  }

  process.exitCode = report() ? 1 : 0;
  console.log('Skill files are installed; required runtimes and accounts are separate. Run npm run doctor and read DEPENDENCIES.md.');
}

main().catch((err) => {
  console.error(`[skills:install] failed: ${err.message}`);
  process.exitCode = 1;
});
