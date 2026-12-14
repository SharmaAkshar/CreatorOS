import * as THREE from 'three';
import { createStudioEngine } from './studio/engine.js';

function readConfig() {
  const params = new URLSearchParams(window.location.search);
  const num = (key, fallback) => {
    const val = Number(params.get(key));
    return Number.isFinite(val) && val > 0 ? val : fallback;
  };
  return {
    render: params.get('render') === '1',
    scene: params.get('scene') || 'demo',
    project: params.get('project') || '',
    projectScene: params.get('projectScene') || '',
    captionsUrl: params.get('captions') || '',
    style: params.get('style') || 'cyber-obsidian',
    width: num('width', 1080),
    height: num('height', 1920),
    fps: num('fps', 30),
    duration: num('duration', 5),
    bpm: num('bpm', 0),
    title: params.get('title') || '',
    subtitle: params.get('subtitle') || '',
    bloom: params.get('bloom') !== '0',
    overlays: params.get('overlays') !== '0'
  };
}

async function fetchJsonSafe(url, fallback = null) {
  try {
    const res = await fetch(url);
    if (!res.ok) return fallback;
    return await res.json();
  } catch {
    return fallback;
  }
}

async function loadSceneModule(config) {
  if (config.scene === 'project' && config.projectScene) {
    return await import(/* @vite-ignore */ config.projectScene);
  }
  if (config.scene === 'template') {
    return await import('./scenes/template.js');
  }
  return await import('./scenes/demo.js');
}

async function boot() {
  const config = readConfig();
  const style = await fetchJsonSafe(`/styles/${encodeURIComponent(config.style)}.json`, {
    name: config.style,
    timing: { fps: 30, duration: 5, bpm: 120 },
    palette: {},
    lighting: {},
    post: {},
    typography: {}
  });

  if (!config.bpm) {
    config.bpm = style?.timing?.bpm || 120;
  }
  const captions = config.captionsUrl ? (await fetchJsonSafe(config.captionsUrl, [])) : [];
  const sceneModule = await loadSceneModule(config);

  const engine = createStudioEngine({
    stageEl: document.getElementById('stage'),
    overlaysEl: document.getElementById('overlays'),
    style,
    config,
    sceneModule,
    captions: Array.isArray(captions) ? captions : []
  });

  if (!config.render) {
    const timer = new THREE.Timer();
    const tick = (ts) => {
      timer.update(ts);
      const elapsed = timer.getElapsed() % config.duration;
      const frame = Math.floor(elapsed * config.fps);
      const progress = config.duration > 0 ? elapsed / config.duration : 0;
      engine.seek(frame, elapsed, progress);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return engine;
}

const readyPromise = boot();

window.__STUDIO__ = {
  ready: readyPromise.then((engine) => {
    window.__STUDIO__.seek = engine.seek;
    window.__STUDIO__.getInfo = engine.getInfo;
    return engine.getInfo();
  }),
  seek() {},
  getInfo() { return null; }
};
