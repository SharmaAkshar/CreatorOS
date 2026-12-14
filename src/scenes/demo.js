/**
 * Original procedural 3D showcase scene (no external assets required).
 * Driven deterministically by (time, progress, beat).
 */
export function createScene({ THREE, style }) {
  const palette = style.palette || {};
  const primaryColor = new THREE.Color(palette.primary || '#d8e4ff');
  const accentAColor = new THREE.Color(palette.accentA || '#00e5ff');
  const accentBColor = new THREE.Color(palette.accentB || '#ff2e93');

  const group = new THREE.Group();

  // Central sculpted torus knot
  const coreGeo = new THREE.TorusKnotGeometry(0.95, 0.28, 180, 28);
  const coreMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.24,
    metalness: 0.86
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = 0.85;
  group.add(coreMesh);

  // Inner glowing icosahedron crystal
  const crystalGeo = new THREE.IcosahedronGeometry(0.46, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: accentAColor,
    emissive: accentAColor,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = 0.85;
  group.add(crystal);

  // Dual counter-orbiting energy rings
  const ringGeo = new THREE.TorusGeometry(1.75, 0.032, 16, 96);
  const ringAMat = new THREE.MeshStandardMaterial({
    color: accentAColor,
    emissive: accentAColor,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.6
  });
  const ringA = new THREE.Mesh(ringGeo, ringAMat);
  ringA.position.y = 0.85;
  group.add(ringA);

  const ringBMat = new THREE.MeshStandardMaterial({
    color: accentBColor,
    emissive: accentBColor,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.6
  });
  const ringB = new THREE.Mesh(ringGeo, ringBMat);
  ringB.position.y = 0.85;
  ringB.scale.setScalar(1.18);
  group.add(ringB);

  // Beat-reactive architectural pillars arranged in a deterministic circle
  const pillars = [];
  const pillarCount = 12;
  const pillarGeo = new THREE.BoxGeometry(0.18, 1.0, 0.18);
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2;
    const radius = 3.1;
    const mat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? accentAColor : accentBColor,
      emissive: i % 2 === 0 ? accentAColor : accentBColor,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.5
    });
    const mesh = new THREE.Mesh(pillarGeo, mat);
    mesh.position.set(Math.cos(angle) * radius, -0.7, Math.sin(angle) * radius);
    group.add(mesh);
    pillars.push({ mesh, angle, idx: i });
  }

  return {
    group,
    update({ time, progress, beat, camera }) {
      const spin = progress * Math.PI * 2;
      coreMesh.rotation.x = spin * 0.5 + 0.35;
      coreMesh.rotation.y = spin;
      coreMesh.position.y = 0.85 + Math.sin(time * 2.1) * 0.12;

      crystal.rotation.y = -spin * 1.5;
      crystal.rotation.z = spin * 0.75;
      const pulseScale = 1 + beat * 0.18;
      crystal.scale.setScalar(pulseScale);
      crystalMat.emissiveIntensity = 1.1 + beat * 1.1;

      ringA.rotation.x = Math.PI * 0.32 + Math.sin(spin) * 0.25;
      ringA.rotation.y = spin * 1.25;

      ringB.rotation.x = -Math.PI * 0.28 + Math.cos(spin) * 0.25;
      ringB.rotation.z = -spin * 1.1;

      for (const p of pillars) {
        const wave = 0.5 + 0.5 * Math.sin(time * 2.8 + p.idx * 0.65);
        const h = 0.45 + wave * 0.95 + beat * 0.45;
        p.mesh.scale.y = h;
        p.mesh.position.y = -1.2 + h * 0.5;
      }

      // Smooth orbital push-in camera move
      const camAngle = -0.35 + progress * 0.7;
      const camDist = 7.4 - progress * 1.6;
      camera.position.set(
        Math.sin(camAngle) * camDist,
        1.75 + Math.sin(progress * Math.PI) * 0.45,
        Math.cos(camAngle) * camDist
      );
      camera.lookAt(0, 0.75, 0);
    }
  };
}
