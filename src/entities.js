import * as THREE from 'three';

/**
 * Enhances weapon visuals, attaches muzzle flash starburst + heat barrel glow,
 * upgrades enemy models with menacing DOOM WARRIORS tactical exo-armor rings,
 * shields, and core lighting while preserving every original animation & hitbox.
 */
export function upgradeWeaponVisuals(gun, textures) {
  gun.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const mat = child.material.clone();
    mat.metalness = Math.min(1, (mat.metalness ?? 0.5) + 0.28);
    mat.roughness = Math.max(0.22, (mat.roughness ?? 0.5) - 0.14);
    mat.envMapIntensity = 1.25;
    child.material = mat;
  });

  // Subtle glowing tactical side rail strip on the DW-X9 Pulse Carbine
  // Local +X points downrange (-Z in camera space) after 100° Y rotation;
  // local -Z faces left toward the player's eye line.
  const railStripMat = new THREE.MeshBasicMaterial({
    color: 0xff6a24,
    transparent: true,
    opacity: 0.92
  });
  const railStrip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.08), railStripMat);
  railStrip.position.set(1.85, 0.36, -0.46);
  gun.add(railStrip);

  // Dynamic point light muzzle flash right at barrel tip (+X = ~6.27 local)
  const muzzleLight = new THREE.PointLight(0xff8c3a, 0, 14, 1.8);
  muzzleLight.position.set(6.4, 0.2, 0.0);
  gun.add(muzzleLight);

  // Multi-blade additive muzzle flash sprite at barrel tip
  const flashMat = new THREE.SpriteMaterial({
    map: textures.muzzleSprite,
    color: 0xffaa55,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const flashSprite = new THREE.Sprite(flashMat);
  flashSprite.position.set(6.55, 0.2, 0.0);
  flashSprite.scale.set(2.8, 2.8, 1);
  gun.add(flashSprite);

  return {
    muzzleLight,
    flashSprite,
    flashMat,
    railStripMat,
    flashTimer: 0,
    heat: 0,
    triggerFlash() {
      this.flashTimer = 0.055;
      this.heat = Math.min(1, this.heat + 0.22);
      this.muzzleLight.intensity = 18;
      this.flashMat.opacity = 1;
      this.flashMat.rotation = Math.random() * Math.PI * 2;
      const s = 2.4 + Math.random() * 1.3;
      this.flashSprite.scale.set(s, s, 1);
    },
    update(delta) {
      if (this.flashTimer > 0) {
        this.flashTimer -= delta;
        if (this.flashTimer <= 0) {
          this.muzzleLight.intensity = 0;
          this.flashMat.opacity = 0;
        } else {
          const t = this.flashTimer / 0.055;
          this.muzzleLight.intensity = 18 * t;
          this.flashMat.opacity = t;
        }
      }
      this.heat = Math.max(0, this.heat - delta * 0.65);
      // Rail color shifts electric orange -> blazing white-red under sustained fire
      this.railStripMat.color.setRGB(1.0, 0.42 - this.heat * 0.22, 0.14 + this.heat * 0.25);
    }
  };
}

/**
 * Attaches menacing tactical exo-rings and ground threat halos onto each enemy instance
 * matching the DOOM WARRIORS Obsidian / Blood Red / Electric Orange art direction.
 */
export function upgradeEnemyInstance(mesh, type) {
  const ringMatBasic = new THREE.MeshStandardMaterial({
    color: 0x1e222b,
    metalness: 0.9,
    roughness: 0.25,
    emissive: new THREE.Color(0xc8102e),
    emissiveIntensity: 0.9
  });

  const ringMatAccent = new THREE.MeshStandardMaterial({
    color: 0x261216,
    metalness: 0.85,
    roughness: 0.3,
    emissive: new THREE.Color(0xff6a24),
    emissiveIntensity: 1.4
  });

  const decorParts = [];

  mesh.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.castShadow = true;
    child.receiveShadow = true;
    child.material = child.material.clone();

    if (type === 1) {
      child.material.color = new THREE.Color(0x2a1820);
      child.material.emissive = new THREE.Color(0xc8102e);
      child.material.emissiveIntensity = 1.9;
      child.material.metalness = 0.72;
      child.material.roughness = 0.32;
    } else if (type === 2) {
      child.material.color = new THREE.Color(0x1f1018);
      child.material.emissive = new THREE.Color(0x9b0d32);
      child.material.emissiveIntensity = 2.2;
      child.material.metalness = 0.8;
      child.material.roughness = 0.25;
    } else if (type === 3) {
      child.material.color = new THREE.Color(0x1b1414);
      child.material.emissive = new THREE.Color(0xff4a14);
      child.material.emissiveIntensity = 1.5;
      child.material.metalness = 0.85;
      child.material.roughness = 0.28;
    }
  });

  const ringsGroup = new THREE.Group();
  mesh.add(ringsGroup);

  if (type === 1) {
    // Vanguard Drone: single tilted armored halo + front optic visor
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.06, 8, 24), ringMatBasic);
    ring.rotation.x = Math.PI * 0.42;
    ringsGroup.add(ring);
    decorParts.push({ obj: ring, rx: 0, ry: 0, rz: 2.2 });

    const optic = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6a24 })
    );
    optic.position.set(0, 0.1, 1.05);
    ringsGroup.add(optic);
  } else if (type === 2) {
    // Phantom Stalker (Miniboss): dual counter-rotating gyroscopic armor rings
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.08, 10, 28), ringMatBasic);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.055, 8, 28), ringMatAccent);
    r2.rotation.x = Math.PI / 2;
    ringsGroup.add(r1, r2);
    decorParts.push({ obj: r1, rx: 1.5, ry: 2.4, rz: 0.6 });
    decorParts.push({ obj: r2, rx: -2.0, ry: 1.2, rz: -1.4 });
  } else if (type === 3) {
    // Obliterator Core (Boss): triple industrial containment rings + pulsing crown spikes
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.09, 10, 36), ringMatBasic);
    const mid = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.07, 10, 32), ringMatAccent);
    mid.rotation.y = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.045, 8, 40), ringMatAccent);
    inner.rotation.x = Math.PI / 2;

    // Containment pylons around boss ring
    const pylonGeo = new THREE.BoxGeometry(0.18, 0.55, 0.18);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(pylonGeo, ringMatBasic);
      p.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, 0);
      p.rotation.z = a;
      outer.add(p);
    }

    ringsGroup.add(outer, mid, inner);
    decorParts.push({ obj: outer, rx: 0.3, ry: 0.8, rz: 0.9 });
    decorParts.push({ obj: mid, rx: -1.1, ry: 0.5, rz: -0.6 });
    decorParts.push({ obj: inner, rx: 0, ry: -1.3, rz: 0 });
  }

  return decorParts;
}

/**
 * Pooled VFX system: properly transparent sparks, expanding shockwave rings,
 * and enemy death explosion bursts (fireball + embers + smoke puffs).
 */
export function createVfxSystem(scene, textures) {
  const sparkCount = 14;
  const impactPool = [];
  const shockwavePool = [];
  const explosionPool = [];

  for (let i = 0; i < 32; i++) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(sparkCount * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: textures.glowSprite,
      color: 0xffaa44,
      size: 0.24,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(geo, mat);
    pts.visible = false;
    scene.add(pts);

    const vels = [];
    for (let j = 0; j < sparkCount; j++) {
      vels.push(new THREE.Vector3());
    }
    impactPool.push({ mesh: pts, mat, active: false, timeAlive: 0, maxLife: 0.32, velocities: vels });
  }

  const ringGeo = new THREE.RingGeometry(0.35, 0.55, 24);
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff6a24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    shockwavePool.push({ mesh, mat, active: false, timeAlive: 0, maxLife: 0.42, maxScale: 4 });
  }

  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures.smokeSprite,
      color: 0x3a3235,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const smoke = new THREE.Sprite(mat);
    smoke.visible = false;
    scene.add(smoke);

    const flashMat = new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xff5a1f,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const flash = new THREE.Sprite(flashMat);
    flash.visible = false;
    scene.add(flash);

    explosionPool.push({
      smoke, smokeMat: mat, flash, flashMat,
      active: false, timeAlive: 0, maxLife: 0.65, baseScale: 2.2
    });
  }

  function spawnImpact(position, isEnemyHit = false) {
    const impact = impactPool.find(p => !p.active);
    if (!impact) return;

    impact.active = true;
    impact.timeAlive = 0;
    impact.maxLife = isEnemyHit ? 0.34 : 0.26;
    impact.mat.color.setHex(isEnemyHit ? 0xff4422 : 0xffbb55);
    impact.mat.size = isEnemyHit ? 0.32 : 0.22;
    impact.mat.opacity = 1;
    impact.mesh.visible = true;
    impact.mesh.position.copy(position);

    const posAttr = impact.mesh.geometry.attributes.position;
    for (let i = 0; i < sparkCount; i++) {
      posAttr.array[i * 3] = 0;
      posAttr.array[i * 3 + 1] = 0;
      posAttr.array[i * 3 + 2] = 0;
      const speed = (isEnemyHit ? 9 : 6) + Math.random() * 8;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      impact.velocities[i].set(
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.sin(phi) * speed,
        Math.sin(theta) * Math.cos(phi) * speed
      );
    }
    posAttr.needsUpdate = true;
  }

  function spawnShockwave(position, color = 0xff6a24, maxScale = 4.5) {
    const sw = shockwavePool.find(s => !s.active);
    if (!sw) return;
    sw.active = true;
    sw.timeAlive = 0;
    sw.maxScale = maxScale;
    sw.mat.color.setHex(color);
    sw.mat.opacity = 0.9;
    sw.mesh.visible = true;
    sw.mesh.position.copy(position);
    sw.mesh.rotation.x = -Math.PI / 2;
    sw.mesh.scale.setScalar(0.3);
  }

  function spawnExplosion(position, scale = 2.0, color = 0xff5a1f) {
    spawnImpact(position, true);
    spawnShockwave(position, color, scale * 2.4);

    const exp = explosionPool.find(e => !e.active);
    if (!exp) return;
    exp.active = true;
    exp.timeAlive = 0;
    exp.baseScale = scale;
    exp.smoke.visible = true;
    exp.flash.visible = true;
    exp.smoke.position.copy(position);
    exp.flash.position.copy(position);
    exp.flashMat.color.setHex(color);
    exp.flashMat.opacity = 1;
    exp.smokeMat.opacity = 0.72;
    exp.flash.scale.setScalar(scale * 1.4);
    exp.smoke.scale.setScalar(scale * 0.9);
  }

  function update(delta) {
    for (const impact of impactPool) {
      if (!impact.active) continue;
      impact.timeAlive += delta;
      if (impact.timeAlive >= impact.maxLife) {
        impact.active = false;
        impact.mesh.visible = false;
        continue;
      }
      const t = impact.timeAlive / impact.maxLife;
      impact.mat.opacity = 1.0 - t;
      const posAttr = impact.mesh.geometry.attributes.position;
      for (let i = 0; i < sparkCount; i++) {
        impact.velocities[i].y -= 14 * delta;
        posAttr.array[i * 3] += impact.velocities[i].x * delta;
        posAttr.array[i * 3 + 1] += impact.velocities[i].y * delta;
        posAttr.array[i * 3 + 2] += impact.velocities[i].z * delta;
      }
      posAttr.needsUpdate = true;
    }

    for (const sw of shockwavePool) {
      if (!sw.active) continue;
      sw.timeAlive += delta;
      if (sw.timeAlive >= sw.maxLife) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const t = sw.timeAlive / sw.maxLife;
      sw.mat.opacity = (1 - t) * 0.85;
      sw.mesh.scale.setScalar(0.3 + t * sw.maxScale);
    }

    for (const exp of explosionPool) {
      if (!exp.active) continue;
      exp.timeAlive += delta;
      if (exp.timeAlive >= exp.maxLife) {
        exp.active = false;
        exp.smoke.visible = false;
        exp.flash.visible = false;
        continue;
      }
      const t = exp.timeAlive / exp.maxLife;
      exp.flash.scale.setScalar(exp.baseScale * (1.2 + t * 2.2));
      exp.flashMat.opacity = Math.max(0, 1 - t * 2.3);
      exp.smoke.position.y += delta * 1.4;
      exp.smoke.scale.setScalar(exp.baseScale * (0.9 + t * 2.6));
      exp.smokeMat.opacity = Math.max(0, 0.65 * (1 - t));
    }
  }

  function reset() {
    for (const p of impactPool) { p.active = false; p.mesh.visible = false; }
    for (const s of shockwavePool) { s.active = false; s.mesh.visible = false; }
    for (const e of explosionPool) { e.active = false; e.smoke.visible = false; e.flash.visible = false; }
  }

  return { spawnImpact, spawnShockwave, spawnExplosion, update, reset };
}
