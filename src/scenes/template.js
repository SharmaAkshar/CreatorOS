/**
 * CreatorOS Reusable Project Scene Template (Three.js r186)
 *
 * Copy to runs/<project-slug>/scene/scene.js via:
 *   npm run scene:init -- --project <project-slug>
 *
 * Contract:
 *   Export `createScene({ THREE, style, config })` returning:
 *   - `group`: THREE.Group added to the studio stage
 *   - `update({ frame, time, progress, beat, camera, rimA, rimB })`:
 *     deterministic pure function of timeline time (no Date.now() or unseeded Math.random()).
 */
export function createScene({ THREE, style }) {
  const palette = style.palette || {};
  const primary = new THREE.Color(palette.primary || '#d8e4ff');
  const accentA = new THREE.Color(palette.accentA || '#00e5ff');
  const accentB = new THREE.Color(palette.accentB || '#ff2e93');

  const group = new THREE.Group();

  const heroGeo = new THREE.OctahedronGeometry(1.05, 1);
  const heroMat = new THREE.MeshStandardMaterial({
    color: primary,
    roughness: 0.3,
    metalness: 0.75
  });
  const hero = new THREE.Mesh(heroGeo, heroMat);
  hero.position.y = 0.8;
  group.add(hero);

  const haloGeo = new THREE.TorusGeometry(1.6, 0.035, 16, 80);
  const haloMat = new THREE.MeshStandardMaterial({
    color: accentA,
    emissive: accentA,
    emissiveIntensity: 1.2,
    roughness: 0.25,
    metalness: 0.6
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.8;
  halo.rotation.x = Math.PI * 0.38;
  group.add(halo);

  const baseGeo = new THREE.CylinderGeometry(1.3, 1.5, 0.22, 48);
  const baseMat = new THREE.MeshStandardMaterial({
    color: accentB,
    roughness: 0.5,
    metalness: 0.4
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = -1.08;
  group.add(base);

  return {
    group,
    update({ time, progress, beat, camera }) {
      hero.rotation.y = progress * Math.PI * 2;
      hero.rotation.x = Math.sin(progress * Math.PI * 2) * 0.25;
      hero.position.y = 0.8 + Math.sin(time * 2.0) * 0.12;

      halo.rotation.z = -progress * Math.PI * 2;
      haloMat.emissiveIntensity = 0.9 + beat * 0.9;

      const distance = 6.8 - progress * 1.1;
      camera.position.set(Math.sin(progress * 0.6 - 0.3) * distance, 1.55, Math.cos(progress * 0.6 - 0.3) * distance);
      camera.lookAt(0, 0.7, 0);
    }
  };
}
