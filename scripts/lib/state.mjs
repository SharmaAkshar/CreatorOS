import fs from 'node:fs';
import path from 'node:path';
import {
  assertInsideWorkspace,
  detectWorkspaceRoot,
  resolveProjectPaths,
  validateProjectSlug
} from './workspace.mjs';

export const STATE_FILE = 'PIPELINE_STATE.json';

export const REQUIRED_APPROVAL_KEYS = [
  'step2_script',
  'step3_reference',
  'step6_storyboard',
  'step7_voiceover',
  'step8_breakdown',
  'step10_animationTool',
  'step12_allShots',
  'step15_final'
];

export const VALID_STATUSES = [
  'ready',
  'env_check',
  'in_progress',
  'awaiting_approval',
  'paused',
  'completed',
  'error'
];

export const VALID_TOOLS = ['google-flow', 'remotion', 'hyperframes', 'threejs'];

export const VALID_SHOT_STATUSES = [
  'pending',
  'image_ready',
  'draft_ready',
  'changes_requested',
  'approved'
];

export const GATED_STEPS = new Set([2, 3, 6, 7, 8, 10, 11, 12, 15]);

export const GATE_RULES = [
  { minStep: 3, key: 'step2_script', label: 'Step 2 script approval' },
  { minStep: 4, key: 'step3_reference', label: 'Step 3 visual reference approval' },
  { minStep: 7, key: 'step6_storyboard', label: 'Step 6 storyboard approval' },
  { minStep: 8, key: 'step7_voiceover', label: 'Step 7 voiceover approval' },
  { minStep: 9, key: 'step8_breakdown', label: 'Step 8 shot breakdown approval' },
  { minStep: 11, key: 'step10_animationTool', label: 'Step 10 animation tool selection' },
  { minStep: 13, key: 'step12_allShots', label: 'Step 12 all-shots approval' }
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

export function createDefaultState() {
  const approvals = {};
  for (const key of REQUIRED_APPROVAL_KEYS) {
    approvals[key] = false;
  }
  return {
    pipelineVersion: '1.0.0',
    currentStep: 1,
    status: 'ready',
    projectSlug: null,
    styleSlug: null,
    animationTool: null,
    totalShots: 0,
    currentShot: 0,
    approvals,
    shots: [],
    runs: [],
    updatedAt: null
  };
}

function isValidIso(val) {
  return typeof val === 'string' && ISO_DATE_RE.test(val) && !Number.isNaN(Date.parse(val));
}

/**
 * Validates PIPELINE_STATE.json structure, types, and gate consistency.
 */
export function validateState(state) {
  const errors = [];
  const warnings = [];

  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return { valid: false, errors: ['State root must be a JSON object.'], warnings };
  }

  if (typeof state.pipelineVersion !== 'string' || !/^\d+\.\d+\.\d+/.test(state.pipelineVersion)) {
    errors.push('pipelineVersion must be a semver string (e.g., "1.0.0").');
  }

  if (!Number.isInteger(state.currentStep) || state.currentStep < 0 || state.currentStep > 15) {
    errors.push(`currentStep must be an integer between 0 and 15 (got ${JSON.stringify(state.currentStep)}).`);
  }

  if (!VALID_STATUSES.includes(state.status)) {
    errors.push(`status must be one of [${VALID_STATUSES.join(', ')}] (got ${JSON.stringify(state.status)}).`);
  }

  if (state.projectSlug !== null) {
    try {
      validateProjectSlug(state.projectSlug, 'projectSlug');
    } catch (err) {
      errors.push(err.message);
    }
  } else if (state.status !== 'ready' && state.status !== 'env_check' && state.currentStep > 1) {
    errors.push('projectSlug is required when advancing past Step 1.');
  }

  if (state.styleSlug !== null) {
    try {
      validateProjectSlug(state.styleSlug, 'styleSlug');
    } catch (err) {
      errors.push(err.message);
    }
  } else if (state.status !== 'ready' && state.currentStep >= 5) {
    errors.push('styleSlug is required at Step 5 and beyond.');
  }

  if (state.animationTool !== null && !VALID_TOOLS.includes(state.animationTool)) {
    errors.push(`animationTool must be null or one of [${VALID_TOOLS.join(', ')}] (got ${JSON.stringify(state.animationTool)}).`);
  } else if (state.status !== 'ready' && state.currentStep >= 11 && state.animationTool === null) {
    errors.push('animationTool is required at Step 11 and beyond.');
  }

  if (!Number.isInteger(state.totalShots) || state.totalShots < 0) {
    errors.push(`totalShots must be a non-negative integer (got ${JSON.stringify(state.totalShots)}).`);
  }

  if (
    !Number.isInteger(state.currentShot) ||
    state.currentShot < 0 ||
    (Number.isInteger(state.totalShots) && state.currentShot > state.totalShots)
  ) {
    errors.push(`currentShot (${state.currentShot}) must be an integer between 0 and totalShots (${state.totalShots}).`);
  }

  if (!state.approvals || typeof state.approvals !== 'object' || Array.isArray(state.approvals)) {
    errors.push('approvals must be an object.');
  } else {
    for (const key of REQUIRED_APPROVAL_KEYS) {
      if (typeof state.approvals[key] !== 'boolean') {
        errors.push(`approvals.${key} must be a boolean.`);
      }
    }
    for (const key of Object.keys(state.approvals)) {
      if (!REQUIRED_APPROVAL_KEYS.includes(key)) {
        warnings.push(`Unknown approval key "approvals.${key}" present.`);
      }
    }
  }

  if (!Array.isArray(state.shots)) {
    errors.push('shots must be an array.');
  } else {
    if (Number.isInteger(state.totalShots) && state.shots.length > 0 && state.shots.length !== state.totalShots) {
      errors.push(`shots length (${state.shots.length}) does not match totalShots (${state.totalShots}).`);
    }
    for (let i = 0; i < state.shots.length; i++) {
      const shot = state.shots[i];
      if (!shot || typeof shot !== 'object') {
        errors.push(`shots[${i}] must be an object.`);
        continue;
      }
      const expectedId = `shot-${String(i + 1).padStart(2, '0')}`;
      if (shot.id !== expectedId) {
        errors.push(`shots[${i}].id must be "${expectedId}" (got ${JSON.stringify(shot.id)}).`);
      }
      if (shot.index !== i + 1) {
        errors.push(`shots[${i}].index must be ${i + 1} (got ${JSON.stringify(shot.index)}).`);
      }
      if (!VALID_SHOT_STATUSES.includes(shot.status)) {
        errors.push(`shots[${i}].status invalid: ${JSON.stringify(shot.status)}.`);
      }
      if (shot.approvedAt !== null && shot.approvedAt !== undefined && !isValidIso(shot.approvedAt)) {
        errors.push(`shots[${i}].approvedAt must be null or ISO-8601 UTC string.`);
      }
      if (shot.status === 'approved' && !shot.approvedAt) {
        warnings.push(`shots[${i}] is approved without approvedAt timestamp.`);
      }
    }
  }

  if (!Array.isArray(state.runs)) {
    errors.push('runs must be an array.');
  } else {
    for (let i = 0; i < state.runs.length; i++) {
      const run = state.runs[i];
      if (!run || typeof run !== 'object') {
        errors.push(`runs[${i}] must be an object.`);
        continue;
      }
      try {
        validateProjectSlug(run.projectSlug, `runs[${i}].projectSlug`);
      } catch (err) {
        errors.push(err.message);
      }
      if (!VALID_STATUSES.includes(run.status)) {
        errors.push(`runs[${i}].status invalid: ${JSON.stringify(run.status)}.`);
      }
      if (!Number.isInteger(run.currentStep) || run.currentStep < 0 || run.currentStep > 15) {
        errors.push(`runs[${i}].currentStep must be 0..15.`);
      }
      if (run.updatedAt !== null && run.updatedAt !== undefined && !isValidIso(run.updatedAt)) {
        errors.push(`runs[${i}].updatedAt must be null or ISO-8601 UTC string.`);
      }
    }
  }

  if (state.updatedAt !== null && !isValidIso(state.updatedAt)) {
    errors.push('updatedAt must be null or a valid ISO-8601 UTC timestamp.');
  }

  // Gate consistency checks for active/paused/completed runs
  if (state.status !== 'ready' && state.approvals && typeof state.approvals === 'object') {
    for (const rule of GATE_RULES) {
      if (state.currentStep >= rule.minStep && state.approvals[rule.key] !== true) {
        errors.push(`Gate inconsistency: currentStep=${state.currentStep} requires approvals.${rule.key}=true.`);
      }
    }
    if (state.currentStep >= 12) {
      if (!state.shots.length || state.shots[0]?.status !== 'approved') {
        errors.push('Gate inconsistency: currentStep >= 12 requires shots[0] ("shot-01") to be approved.');
      }
    }
    if (state.currentStep >= 13 && state.shots.some((s) => s.status !== 'approved')) {
      errors.push('Gate inconsistency: currentStep >= 13 requires every shot to have status "approved".');
    }
    if (state.status === 'completed' && (state.currentStep !== 15 || state.approvals.step15_final !== true)) {
      errors.push('Gate inconsistency: status="completed" requires currentStep=15 and approvals.step15_final=true.');
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function readState(rootDir) {
  const filePath = assertInsideWorkspace(rootDir, STATE_FILE, STATE_FILE);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing ${STATE_FILE} at ${filePath}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(`Failed to parse ${STATE_FILE}: ${err.message}`);
  }
  const check = validateState(parsed);
  if (!check.valid) {
    throw new Error(`Invalid ${STATE_FILE}:\n - ${check.errors.join('\n - ')}`);
  }
  return parsed;
}

export function validateStateFile(rootDir) {
  const filePath = assertInsideWorkspace(rootDir, STATE_FILE, STATE_FILE);
  if (!fs.existsSync(filePath)) {
    return { valid: false, errors: [`Missing ${STATE_FILE} at ${filePath}`], warnings: [], state: null };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const res = validateState(parsed);
    return { ...res, state: parsed };
  } catch (err) {
    return { valid: false, errors: [`Corrupt JSON in ${STATE_FILE}: ${err.message}`], warnings: [], state: null };
  }
}

function atomicWriteJson(targetPath, data) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
  const payload = JSON.stringify(data, null, 2) + '\n';
  try {
    fs.writeFileSync(tmpPath, payload, 'utf8');
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        fs.renameSync(tmpPath, targetPath);
        return;
      } catch (err) {
        lastErr = err;
        if (err.code !== 'EPERM' && err.code !== 'EBUSY') throw err;
      }
    }
    throw lastErr;
  } finally {
    if (fs.existsSync(tmpPath)) {
      try { fs.rmSync(tmpPath, { force: true }); } catch { /* ignore cleanup */ }
    }
  }
}

function syncRunEntry(state, overrides = {}) {
  if (!state.projectSlug) return;
  const now = state.updatedAt || new Date().toISOString();
  const idx = state.runs.findIndex((r) => r.projectSlug === state.projectSlug);
  const existing = idx >= 0 ? state.runs[idx] : null;
  const entry = {
    projectSlug: state.projectSlug,
    status: state.status,
    currentStep: state.currentStep,
    styleSlug: state.styleSlug,
    animationTool: state.animationTool,
    totalShots: state.totalShots,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    finalOutput: overrides.finalOutput ?? existing?.finalOutput ?? null
  };
  if (idx >= 0) {
    state.runs[idx] = entry;
  } else {
    state.runs.push(entry);
  }
}

export function writeStateAtomic(rootDir, state, { syncProjectSnapshot = true } = {}) {
  const next = structuredClone(state);
  next.updatedAt = new Date().toISOString();
  syncRunEntry(next);

  const check = validateState(next);
  if (!check.valid) {
    throw new Error(`Refusing to write invalid state:\n - ${check.errors.join('\n - ')}`);
  }

  const statePath = assertInsideWorkspace(rootDir, STATE_FILE, STATE_FILE);
  atomicWriteJson(statePath, next);

  if (syncProjectSnapshot && next.projectSlug) {
    const paths = resolveProjectPaths(rootDir, next.projectSlug);
    if (fs.existsSync(paths.runDir)) {
      atomicWriteJson(paths.stateSnapshot, next);
    }
  }

  return next;
}

/**
 * Checks whether transitioning from state.currentStep to targetStep is permitted.
 */
export function canTransition(state, targetStep) {
  if (!Number.isInteger(targetStep) || targetStep < 0 || targetStep > 15) {
    return { allowed: false, reason: `Target step ${targetStep} is out of bounds (0..15).` };
  }
  if (state.status === 'paused') {
    return { allowed: false, reason: 'Pipeline is paused. Resume the project before advancing steps.' };
  }
  if (state.status === 'completed' && targetStep !== 15) {
    return { allowed: false, reason: 'Project is completed. Create a new project to start another run.' };
  }

  // Step 6 -> Step 4 style loop rule
  if (state.currentStep === 6 && targetStep === 4) {
    return { allowed: true, reason: 'Step 6 -> Step 4 style revision loop.' };
  }

  // Step 0 -> Step 1 after environment preparation
  if (state.currentStep === 0 && targetStep === 1) {
    return { allowed: true, reason: 'Step 0 -> Step 1 entry.' };
  }

  if (targetStep === state.currentStep) {
    return { allowed: true, reason: 'Remaining on current step.' };
  }

  if (targetStep > state.currentStep + 1) {
    return {
      allowed: false,
      reason: `Strict sequential order: cannot skip from Step ${state.currentStep} to Step ${targetStep}.`
    };
  }

  if (targetStep < state.currentStep) {
    return {
      allowed: false,
      reason: `Cannot move backwards from Step ${state.currentStep} to Step ${targetStep} (only Step 6 -> Step 4 loop is allowed).`
    };
  }

  if (targetStep >= 2 && !state.projectSlug) {
    return { allowed: false, reason: 'Cannot advance to Step 2 without an active projectSlug (run new-project).' };
  }

  for (const rule of GATE_RULES) {
    if (targetStep >= rule.minStep && state.approvals[rule.key] !== true) {
      return {
        allowed: false,
        reason: `Approval gate blocked: ${rule.label} (approvals.${rule.key}) must be approved by the user before entering Step ${targetStep}.`
      };
    }
  }

  if (targetStep >= 5 && !state.styleSlug) {
    return { allowed: false, reason: 'Cannot enter Step 5 without a styleSlug (run set-style).' };
  }

  if (targetStep >= 9 && state.totalShots <= 0) {
    return { allowed: false, reason: 'Cannot enter Step 9 without totalShots > 0 (run set-shots).' };
  }

  if (targetStep >= 11 && !state.animationTool) {
    return { allowed: false, reason: 'Cannot enter Step 11 without an animationTool (run set-tool).' };
  }

  if (targetStep >= 12) {
    if (!state.shots.length || state.shots[0]?.status !== 'approved') {
      return {
        allowed: false,
        reason: 'Step 11 per-shot gate blocked: Shot 01 must be explicitly approved before Step 12.'
      };
    }
  }

  if (targetStep >= 13) {
    const unapproved = state.shots.filter((s) => s.status !== 'approved').map((s) => s.id);
    if (unapproved.length > 0) {
      return {
        allowed: false,
        reason: `Step 12 gate blocked: unapproved shots remain (${unapproved.join(', ')}).`
      };
    }
  }

  return { allowed: true, reason: 'Transition allowed.' };
}

export function createProject(rootDir, projectSlug) {
  const slug = validateProjectSlug(projectSlug);
  const current = readState(rootDir);
  const paths = resolveProjectPaths(rootDir, slug);

  // Create standardized isolated run folder tree
  for (const dir of [
    paths.runDir,
    paths.referencesDir,
    paths.storyboardDir,
    paths.audioDir,
    paths.shotsDir,
    paths.clipsDir,
    paths.editDir,
    paths.outputDir
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const next = createDefaultState();
  next.runs = structuredClone(current.runs || []);
  if (current.projectSlug && current.projectSlug !== slug && current.status !== 'completed') {
    const prevIdx = next.runs.findIndex((r) => r.projectSlug === current.projectSlug);
    if (prevIdx >= 0 && next.runs[prevIdx].status !== 'completed') {
      next.runs[prevIdx].status = 'paused';
      next.runs[prevIdx].updatedAt = new Date().toISOString();
    }
  }

  next.currentStep = 1;
  next.status = 'in_progress';
  next.projectSlug = slug;
  return writeStateAtomic(rootDir, next);
}

export function advanceStep(rootDir, targetStep) {
  const state = readState(rootDir);
  const check = canTransition(state, targetStep);
  if (!check.allowed) {
    throw new Error(check.reason);
  }

  const next = structuredClone(state);
  if (state.currentStep === 6 && targetStep === 4) {
    next.approvals.step6_storyboard = false;
  }
  next.currentStep = targetStep;
  next.status = GATED_STEPS.has(targetStep) ? 'awaiting_approval' : 'in_progress';
  return writeStateAtomic(rootDir, next);
}

export function recordApproval(rootDir, gateKey, { confirmUserApproval = false } = {}) {
  if (confirmUserApproval !== true) {
    throw new Error(
      `Refusing to approve "${gateKey}" without explicit user confirmation (pass --confirm-user-approval).`
    );
  }
  if (!REQUIRED_APPROVAL_KEYS.includes(gateKey)) {
    throw new Error(`Unknown approval gate "${gateKey}". Valid gates: ${REQUIRED_APPROVAL_KEYS.join(', ')}`);
  }

  const state = readState(rootDir);
  if (!state.projectSlug) {
    throw new Error('Cannot record approval without an active projectSlug.');
  }

  if (gateKey === 'step10_animationTool' && !state.animationTool) {
    throw new Error('Cannot approve step10_animationTool before animationTool is selected via set-tool.');
  }
  if (gateKey === 'step8_breakdown' && state.totalShots <= 0) {
    throw new Error('Cannot approve step8_breakdown before totalShots is initialized via set-shots.');
  }
  if (gateKey === 'step12_allShots') {
    if (!state.shots.length || state.shots.some((s) => s.status !== 'approved')) {
      throw new Error('Cannot approve step12_allShots while one or more shots are not approved.');
    }
  }

  const next = structuredClone(state);
  next.approvals[gateKey] = true;
  return writeStateAtomic(rootDir, next);
}

export function setStyle(rootDir, styleSlug) {
  const slug = validateProjectSlug(styleSlug, 'styleSlug');
  const styleJson = assertInsideWorkspace(rootDir, path.join('styles', `${slug}.json`), 'styleJson');
  if (!fs.existsSync(styleJson)) {
    throw new Error(`Style JSON not found: styles/${slug}.json`);
  }
  const state = readState(rootDir);
  const next = structuredClone(state);
  next.styleSlug = slug;
  return writeStateAtomic(rootDir, next);
}

export function setAnimationTool(rootDir, tool) {
  if (!VALID_TOOLS.includes(tool)) {
    throw new Error(`Invalid animationTool "${tool}". Valid tools: ${VALID_TOOLS.join(', ')}`);
  }
  const state = readState(rootDir);
  const next = structuredClone(state);
  next.animationTool = tool;
  return writeStateAtomic(rootDir, next);
}

export function initShots(rootDir, totalShots) {
  const count = Number(totalShots);
  if (!Number.isInteger(count) || count <= 0) {
    throw new Error(`totalShots must be a positive integer (got ${totalShots}).`);
  }
  const state = readState(rootDir);
  const next = structuredClone(state);
  next.totalShots = count;
  next.currentShot = 1;
  next.shots = Array.from({ length: count }, (_, idx) => ({
    id: `shot-${String(idx + 1).padStart(2, '0')}`,
    index: idx + 1,
    status: 'pending',
    approvedAt: null,
    notes: ''
  }));
  return writeStateAtomic(rootDir, next);
}

export function updateShot(rootDir, shotNumber, status, { notes = '', confirmUserApproval = false } = {}) {
  const num = Number(shotNumber);
  if (!VALID_SHOT_STATUSES.includes(status)) {
    throw new Error(`Invalid shot status "${status}". Valid: ${VALID_SHOT_STATUSES.join(', ')}`);
  }
  const state = readState(rootDir);
  if (!Number.isInteger(num) || num < 1 || num > state.totalShots) {
    throw new Error(`Shot number ${shotNumber} out of range (1..${state.totalShots}).`);
  }
  if (status === 'approved' && confirmUserApproval !== true) {
    throw new Error('Refusing to mark shot approved without explicit user approval (--confirm-user-approval).');
  }
  // Enforce strict one-by-one shot progression for video draft/approval
  if ((status === 'draft_ready' || status === 'approved') && num > 1) {
    const prev = state.shots[num - 2];
    if (!prev || prev.status !== 'approved') {
      throw new Error(
        `Per-shot gate violation: cannot mark shot-${String(num).padStart(2, '0')} as "${status}" before shot-${String(num - 1).padStart(2, '0')} is approved.`
      );
    }
  }

  const next = structuredClone(state);
  const idx = num - 1;
  next.shots[idx] = {
    ...next.shots[idx],
    status,
    notes: notes || next.shots[idx].notes || '',
    approvedAt: status === 'approved' ? new Date().toISOString() : null
  };
  next.currentShot = num;
  if (status === 'draft_ready' || status === 'changes_requested') {
    next.status = 'awaiting_approval';
  }
  return writeStateAtomic(rootDir, next);
}

export function completeProject(rootDir, { finalOutput = null, confirmUserApproval = false } = {}) {
  if (confirmUserApproval !== true) {
    throw new Error('Refusing to complete project without explicit user approval (--confirm-user-approval).');
  }
  const state = readState(rootDir);
  if (!state.projectSlug) {
    throw new Error('No active project to complete.');
  }
  if (state.currentStep !== 15) {
    throw new Error(`Cannot complete project at Step ${state.currentStep}; must be at Step 15.`);
  }
  if (state.approvals.step15_final !== true) {
    throw new Error('Cannot complete project before approvals.step15_final is true.');
  }

  const paths = resolveProjectPaths(rootDir, state.projectSlug);
  const resolvedOut = finalOutput
    ? assertInsideWorkspace(rootDir, finalOutput, 'finalOutput')
    : paths.finalVideo;
  const relOut = path.relative(rootDir, resolvedOut).replace(/\\/g, '/');

  const next = structuredClone(state);
  next.status = 'completed';
  next.updatedAt = new Date().toISOString();
  syncRunEntry(next, { finalOutput: relOut });
  return writeStateAtomic(rootDir, next);
}

export function pauseProject(rootDir) {
  const state = readState(rootDir);
  if (!state.projectSlug) {
    throw new Error('No active project to pause.');
  }
  if (state.status === 'completed') {
    throw new Error('Cannot pause an already completed project.');
  }
  const next = structuredClone(state);
  next.status = 'paused';
  return writeStateAtomic(rootDir, next);
}

export function resumeProject(rootDir, targetSlug = null) {
  const current = readState(rootDir);
  if (!targetSlug || targetSlug === current.projectSlug) {
    if (!current.projectSlug) {
      throw new Error('No active project to resume. Pass a project slug or run new-project <slug>.');
    }
    const next = structuredClone(current);
    if (next.status === 'paused') {
      next.status = GATED_STEPS.has(next.currentStep) ? 'awaiting_approval' : 'in_progress';
    }
    return writeStateAtomic(rootDir, next);
  }

  const slug = validateProjectSlug(targetSlug);
  const paths = resolveProjectPaths(rootDir, slug);
  if (!fs.existsSync(paths.stateSnapshot)) {
    throw new Error(`Cannot resume "${slug}": missing snapshot ${paths.stateSnapshot}`);
  }
  const snapshot = JSON.parse(fs.readFileSync(paths.stateSnapshot, 'utf8'));
  const check = validateState(snapshot);
  if (!check.valid) {
    throw new Error(`Corrupt project snapshot for "${slug}": ${check.errors.join('; ')}`);
  }

  const next = structuredClone(snapshot);
  next.runs = structuredClone(current.runs || snapshot.runs || []);
  if (current.projectSlug && current.projectSlug !== slug && current.status !== 'completed') {
    const prevIdx = next.runs.findIndex((r) => r.projectSlug === current.projectSlug);
    if (prevIdx >= 0 && next.runs[prevIdx].status !== 'completed') {
      next.runs[prevIdx].status = 'paused';
      next.runs[prevIdx].updatedAt = new Date().toISOString();
    }
  }
  if (next.status === 'paused') {
    next.status = GATED_STEPS.has(next.currentStep) ? 'awaiting_approval' : 'in_progress';
  }
  return writeStateAtomic(rootDir, next);
}

export function resetState(rootDir, { confirmReset = false } = {}) {
  if (confirmReset !== true) {
    throw new Error('Refusing to reset PIPELINE_STATE.json without --confirm-reset.');
  }
  const next = createDefaultState();
  const statePath = assertInsideWorkspace(rootDir, STATE_FILE, STATE_FILE);
  atomicWriteJson(statePath, next);
  return next;
}
