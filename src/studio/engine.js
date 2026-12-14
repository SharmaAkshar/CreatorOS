import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createOverlayController } from './overlays.js';

/**
 * Deterministic Three.js r186 studio engine controlled by window.__STUDIO__.seek(frame, time, progress).
 */
export function createStudioEngine({ stageEl, overlaysEl, style, config, sceneModule, captions = [] }) {
  const { width, height, fps, duration, bpm, bloom } = config;
  const palette = style.palette || {};
  const lighting = style.lighting || {};
  const post = style.post || {};

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = post.exposure ?? 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stageEl.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(palette.background || '#05070e');
  const fogColor = new THREE.Color(palette.fog || palette.background || '#05070e');
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2(fogColor, palette.fogDensity ?? 0.05);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = lighting.environmentIntensity ?? 0.85;

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
  camera.position.set(0, 1.8, 7.2);
  camera.lookAt(0, 0.6, 0);

  // Stage floor and grid
  const floorGeo = new THREE.PlaneGeometry(40, 40);
  const floorMat = new THREE.MeshStandardMaterial({
    color: palette.floor || '#070a14',
    roughness: 0.72,
    metalness: 0.18
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.2;
  scene.add(floor);

  const grid = new THREE.GridHelper(
    28,
    28,
    palette.gridPrimary || '#233258',
    palette.gridSecondary || '#111930'
  );
  grid.position.y = -1.19;
  scene.add(grid);

  // Studio three-point + dual-rim lighting rig
  const ambient = new THREE.AmbientLight(
    lighting.ambientColor || '#8aa4ff',
    lighting.ambientIntensity ?? 0.35
  );
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(
    lighting.keyColor || '#fff2df',
    lighting.keyIntensity ?? 2.8
  );
  keyLight.position.set(3.5, 6.0, 4.5);
  scene.add(keyLight);

  const rimA = new THREE.PointLight(
    lighting.rimAColor || palette.accentA || '#00e5ff',
    lighting.rimAIntensity ?? 26,
    24,
    2
  );
  rimA.position.set(-4.2, 2.2, -2.5);
  scene.add(rimA);

  const rimB = new THREE.PointLight(
    lighting.rimBColor || palette.accentB || '#ff2e93',
    lighting.rimBIntensity ?? 24,
    24,
    2
  );
  rimB.position.set(4.2, 1.8, -2.8);
  scene.add(rimB);

  // Post-processing composer
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomCfg = post.bloom || {};
  if (bloom && bloomCfg.enabled !== false) {
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloomCfg.strength ?? 0.38,
      bloomCfg.radius ?? 0.55,
      bloomCfg.threshold ?? 0.72
    );
    composer.addPass(bloomPass);
  }
  composer.addPass(new OutputPass());

  const userScene = sceneModule.createScene({ THREE, style, config });
  if (userScene?.group) {
    scene.add(userScene.group);
  }

  const overlays = createOverlayController({
    rootEl: overlaysEl,
    style,
    config,
    captions
  });

  function seek(frame, time, progress) {
    const safeTime = Number.isFinite(time) ? time : frame / fps;
    const safeProgress = Number.isFinite(progress)
      ? progress
      : (duration > 0 ? Math.min(1, safeTime / duration) : 0);
    const beatPhase = ((safeTime * bpm) / 60) % 1;
    const beatPulse = Math.exp(-5.0 * beatPhase);

    if (typeof userScene?.update === 'function') {
      userScene.update({
        frame,
        time: safeTime,
        progress: safeProgress,
        beat: beatPulse,
        camera,
        rimA,
        rimB
      });
    }

    overlays.update({
      frame,
      time: safeTime,
      progress: safeProgress,
      beat: beatPulse
    });

    composer.render();
  }

  // Render initial poster frame immediately
  seek(0, 0, 0);

  return {
    seek,
    getInfo() {
      return {
        threeRevision: THREE.REVISION,
        width,
        height,
        fps,
        duration,
        bpm,
        style: style.name || config.style,
        scene: config.scene
      };
    },
    dispose() {
      pmrem.dispose();
      envTex.dispose();
      composer.dispose();
      renderer.dispose();
    }
  };
}
