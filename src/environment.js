import * as THREE from 'three';

/**
 * Enhances the existing warehouse.glb arena with cinematic industrial architecture,
 * dramatic lighting, emergency beacons, rotating exhaust fans, holographic signage,
 * fog, and atmospheric drifting ember/dust particles — WITHOUT altering the collision
 * octree or blocking gameplay lanes.
 */
export function enhanceArenaEnvironment(scene, level, textures) {
  // Cinematic dark industrial fog
  scene.fog = new THREE.FogExp2(0x090a0e, 0.02);

  // Measure real world bounds of warehouse.glb
  level.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(level);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);

  // Upgrade existing warehouse materials to gritty industrial PBR look
  level.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;

    const name = child.name || '';
    const matName = (child.material && child.material.name) || '';

    if (name.includes('Emissive') || matName.includes('Emissive')) {
      const mat = child.material.clone();
      mat.color = new THREE.Color(0x2a1410);
      mat.emissive = new THREE.Color(0xff5518);
      mat.emissiveIntensity = 2.6;
      child.material = mat;
    } else if (name.includes('WetConcrete') || matName.includes('WetConcrete')) {
      const mat = child.material.clone();
      mat.color = new THREE.Color(0x3a3d46);
      mat.roughness = 0.28;
      mat.metalness = 0.45;
      mat.envMapIntensity = 1.15;
      child.material = mat;
    } else if (name.includes('Metal') || matName.includes('Metal')) {
      const mat = child.material.clone();
      mat.color = new THREE.Color(0x464b57);
      mat.roughness = 0.48;
      mat.metalness = 0.78;
      mat.bumpMap = textures.gunmetalBump;
      mat.bumpScale = 0.02;
      mat.envMapIntensity = 1.1;
      child.material = mat;
    }
  });

  // Shared materials for decorative industrial props (zero collision impact)
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a2e38,
    map: textures.gunmetalMap,
    bumpMap: textures.gunmetalBump,
    bumpScale: 0.025,
    metalness: 0.82,
    roughness: 0.42
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x12141a,
    metalness: 0.75,
    roughness: 0.55
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.hazardMap,
    roughness: 0.6,
    metalness: 0.35
  });

  const orangeLightMat = new THREE.MeshBasicMaterial({ color: 0xff6a24 });
  const redLightMat = new THREE.MeshBasicMaterial({ color: 0xc8102e });

  const decorGroup = new THREE.Group();
  decorGroup.name = 'DoomWarriorsArenaDecor';
  scene.add(decorGroup);

  const floorY = bounds.min.y > -0.5 && bounds.min.y < 0.5 ? bounds.min.y : 0;
  const wallHalfW = Math.min(8.0, Math.max(5.5, size.x * 0.47));
  const ceilY = Math.min(bounds.max.y - 0.15, floorY + Math.max(4.4, size.y * 0.88));
  const minZ = bounds.min.z + 1.5;
  const maxZ = bounds.max.z - 1.5;

  // Center tactical lane markings slightly above floor (no z-fighting)
  const laneGeo = new THREE.PlaneGeometry(Math.min(7.2, wallHalfW * 0.9), Math.max(20, size.z - 4));
  const laneMat = new THREE.MeshBasicMaterial({
    map: textures.laneDecalMap,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const laneMesh = new THREE.Mesh(laneGeo, laneMat);
  laneMesh.rotation.x = -Math.PI / 2;
  laneMesh.position.set(center.x, floorY + 0.02, center.z);
  decorGroup.add(laneMesh);

  // Heavy bulkhead ribs, overhead light gantries, and emergency beacons
  const ribSpacing = 7.5;
  const beaconLights = [];
  const beaconBulbs = [];
  const exhaustFans = [];

  const ribColGeo = new THREE.BoxGeometry(0.48, ceilY - floorY, 0.56);
  const beamGeo = new THREE.BoxGeometry(wallHalfW * 2.02, 0.38, 0.56);
  const hazardBaseGeo = new THREE.BoxGeometry(0.62, 0.55, 0.72);
  const stripGeo = new THREE.BoxGeometry(wallHalfW * 0.9, 0.09, 0.18);
  const conduitGeo = new THREE.CylinderGeometry(0.09, 0.09, ceilY - floorY, 8);
  const bulbGeo = new THREE.SphereGeometry(0.13, 10, 10);

  let idx = 0;
  for (let z = minZ + 2; z <= maxZ - 2; z += ribSpacing) {
    const isHazard = idx % 2 === 0;

    // Left & right structural columns tucked tightly along outer walls
    for (const side of [-1, 1]) {
      const colX = center.x + side * (wallHalfW - 0.15);

      const col = new THREE.Mesh(ribColGeo, steelMat);
      col.position.set(colX, floorY + (ceilY - floorY) * 0.5, z);
      decorGroup.add(col);

      const base = new THREE.Mesh(hazardBaseGeo, hazardMat);
      base.position.set(colX - side * 0.06, floorY + 0.28, z);
      decorGroup.add(base);

      // Vertical conduit pipe beside pillar
      const pipe = new THREE.Mesh(conduitGeo, darkTrimMat);
      pipe.position.set(colX - side * 0.32, floorY + (ceilY - floorY) * 0.5, z + 0.32);
      decorGroup.add(pipe);

      // Vertical glowing accent strip
      const vStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.8, 0.06),
        isHazard ? redLightMat : orangeLightMat
      );
      vStrip.position.set(colX - side * 0.26, floorY + 1.9, z);
      decorGroup.add(vStrip);
    }

    // Overhead gantry beam
    const beam = new THREE.Mesh(beamGeo, steelMat);
    beam.position.set(center.x, ceilY - 0.15, z);
    decorGroup.add(beam);

    // Light fixture strip under beam
    const strip = new THREE.Mesh(stripGeo, isHazard ? orangeLightMat : redLightMat);
    strip.position.set(center.x, ceilY - 0.38, z);
    decorGroup.add(strip);

    // Emergency wall beacon & dynamic colored point light on alternating ribs
    if (idx % 2 === 0 && beaconLights.length < 4) {
      const side = (idx % 4 === 0) ? -1 : 1;
      const bx = center.x + side * (wallHalfW - 0.45);
      const by = floorY + Math.min(3.1, (ceilY - floorY) * 0.68);

      const bulb = new THREE.Mesh(bulbGeo, redLightMat.clone());
      bulb.position.set(bx, by, z);
      decorGroup.add(bulb);
      beaconBulbs.push({ mesh: bulb, phase: idx * 1.4 });

      const pt = new THREE.PointLight(idx % 4 === 0 ? 0xc8102e : 0xff6a24, 6.5, 16, 1.8);
      pt.position.set(bx - side * 0.35, by - 0.1, z);
      decorGroup.add(pt);
      beaconLights.push({ light: pt, baseIntensity: idx % 4 === 0 ? 7.5 : 5.5, phase: idx * 1.4 });
    }

    idx++;
  }

  // Holographic signage facing downrange at both ends of the corridor
  const signMat1 = new THREE.MeshBasicMaterial({ map: textures.signDoom, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const signMat2 = new THREE.MeshBasicMaterial({ map: textures.signDanger, transparent: true, opacity: 0.9, side: THREE.DoubleSide });

  const sign1 = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), signMat1);
  sign1.position.set(center.x, ceilY - 1.25, bounds.min.z + 2.2);
  decorGroup.add(sign1);

  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.5), signMat2);
  sign2.position.set(center.x, ceilY - 1.25, bounds.max.z - 2.2);
  sign2.rotation.y = Math.PI;
  decorGroup.add(sign2);

  // Rotating industrial exhaust fans at corridor ends (high overhead, purely visual)
  const fanHousingGeo = new THREE.TorusGeometry(1.15, 0.14, 10, 24);
  const fanBladeGeo = new THREE.BoxGeometry(2.05, 0.24, 0.06);
  for (const end of [
    { z: bounds.min.z + 0.8, rotY: 0 },
    { z: bounds.max.z - 0.8, rotY: Math.PI }
  ]) {
    const housing = new THREE.Mesh(fanHousingGeo, darkTrimMat);
    housing.position.set(center.x, ceilY - 1.5, end.z);
    housing.rotation.y = end.rotY;
    decorGroup.add(housing);

    const bladeGroup = new THREE.Group();
    bladeGroup.position.copy(housing.position);
    bladeGroup.position.z += end.rotY === 0 ? 0.06 : -0.06;
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(fanBladeGeo, steelMat);
      blade.rotation.z = (b / 3) * Math.PI;
      bladeGroup.add(blade);
    }
    decorGroup.add(bladeGroup);
    exhaustFans.push(bladeGroup);
  }

  // Atmospheric drifting embers + industrial dust motes
  const emberCount = 140;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSpeeds = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPositions[i * 3] = center.x + (Math.random() - 0.5) * wallHalfW * 1.9;
    emberPositions[i * 3 + 1] = floorY + Math.random() * (ceilY - floorY);
    emberPositions[i * 3 + 2] = bounds.min.z + Math.random() * size.z;
    emberSpeeds[i] = 0.25 + Math.random() * 0.75;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    color: 0xff7733,
    size: 0.16,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  scene.add(embers);

  // Subtle floor haze dust
  const dustCount = 80;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = center.x + (Math.random() - 0.5) * wallHalfW * 1.85;
    dustPositions[i * 3 + 1] = floorY + 0.15 + Math.random() * 1.6;
    dustPositions[i * 3 + 2] = bounds.min.z + Math.random() * size.z;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: textures.smokeSprite,
    color: 0x6b7282,
    size: 1.6,
    transparent: true,
    opacity: 0.11,
    depthWrite: false
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // Subtle animated ambient glow along corridor floor center
  const heroLight = new THREE.PointLight(0xff6a24, 9, 28, 1.5);
  heroLight.position.set(center.x, ceilY - 0.9, center.z);
  decorGroup.add(heroLight);

  let particlesEnabled = true;

  function setParticlesEnabled(enabled) {
    particlesEnabled = enabled;
    embers.visible = enabled;
    dust.visible = enabled;
  }

  function update(elapsed, delta) {
    // Rotate industrial exhaust fans
    for (let i = 0; i < exhaustFans.length; i++) {
      exhaustFans[i].rotation.z += delta * (i === 0 ? 1.8 : -1.5);
    }

    // Pulse emergency beacons
    for (let i = 0; i < beaconLights.length; i++) {
      const b = beaconLights[i];
      const wave = 0.55 + 0.45 * Math.sin(elapsed * 3.1 + b.phase);
      const flicker = Math.sin(elapsed * 19 + b.phase * 3) > 0.96 ? 0.25 : 1.0;
      b.light.intensity = b.baseIntensity * wave * flicker;
      beaconBulbs[i].mesh.scale.setScalar(0.85 + wave * 0.25);
    }

    // Animate embers rising & drifting
    if (particlesEnabled) {
      const ep = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        const idx3 = i * 3;
        ep[idx3 + 1] += emberSpeeds[i] * delta;
        ep[idx3] += Math.sin(elapsed * 0.9 + i) * 0.18 * delta;
        if (ep[idx3 + 1] > ceilY) {
          ep[idx3 + 1] = floorY + 0.05;
          ep[idx3] = center.x + (Math.random() - 0.5) * wallHalfW * 1.9;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;

      const dp = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        const idx3 = i * 3;
        dp[idx3] += Math.cos(elapsed * 0.25 + i * 0.7) * 0.12 * delta;
        dp[idx3 + 2] += 0.2 * delta;
        if (dp[idx3 + 2] > bounds.max.z) dp[idx3 + 2] = bounds.min.z;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
  }

  return {
    bounds,
    center,
    wallHalfW,
    floorY,
    ceilY,
    update,
    setParticlesEnabled
  };
}
