// Géométrie de la Terre qui se fend en deux (demi-sphères à couture dentelée, coupe intérieure, ruban de la fissure).
// Reprise du composant de l'équipe : github.com/nuit-info-b24/main-project (src/utils/earthGeometry.js), porté en Three.js pur.
// Licence MIT.
import * as THREE from 'three';

/**
 * Deterministic organic jagged meridian offset so the left half, right half,
 * inner crust cap, clouds, and crack glow ribbon interlock seamlessly.
 */
export function getSeamAngleOffset(theta, isBack = false) {
  const poleMask = Math.pow(Math.sin(theta), 0.72);
  const phase = isBack ? 2.4 : 0.0;
  const offset =
    Math.sin(theta * 5.0 + phase) * 0.044 +
    Math.sin(theta * 11.0 + 1.3 + phase) * 0.021 +
    Math.sin(theta * 23.0 - 0.7 + phase) * 0.011 +
    Math.cos(theta * 39.0 + 1.9 + phase) * 0.005;
  return offset * poleMask;
}

/**
 * Builds one curved spherical hemisphere ('left' or 'right') along the jagged front/back meridian.
 * Preserves continuous spherical normals and wrap-safe UVs so both halves form a seamless sphere at split = 0.
 */
export function createEarthHalfGeometry(
  side = 'left',
  radius = 2.0,
  widthSegments = 64,
  heightSegments = 96
) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegments; iy++) {
    const v = iy / heightSegments;
    const theta = v * Math.PI; // 0 (north pole) -> PI (south pole)
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    const phiFront = Math.PI * 0.5 + getSeamAngleOffset(theta, false);
    const phiBack = Math.PI * 1.5 + getSeamAngleOffset(theta, true);

    // Right half spans front (+Z) -> right (+X) -> back (-Z)
    // Left half spans back (-Z) -> left (-X) -> front (+Z, wrapped +2PI)
    const phiStart = side === 'right' ? phiFront : phiBack;
    const phiEnd = side === 'right' ? phiBack : phiFront + Math.PI * 2;

    for (let ix = 0; ix <= widthSegments; ix++) {
      const uFrac = ix / widthSegments;
      const phi = phiStart + uFrac * (phiEnd - phiStart);

      const nx = -Math.cos(phi) * sinTheta;
      const ny = cosTheta;
      const nz = Math.sin(phi) * sinTheta;

      positions.push(nx * radius, ny * radius, nz * radius);
      normals.push(nx, ny, nz);

      // Uses RepeatWrapping on textures so phi > 2PI wraps cleanly with zero seam
      uvs.push(phi / (Math.PI * 2), 1 - v);
    }
  }

  const rowStride = widthSegments + 1;
  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < widthSegments; ix++) {
      const a = iy * rowStride + ix;
      const b = (iy + 1) * rowStride + ix;
      const c = (iy + 1) * rowStride + (ix + 1);
      const d = iy * rowStride + (ix + 1);

      // Outward-facing winding: (dTheta x dPhi) points radially outward
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

/**
 * Builds the solid fractured inner cross-section cap for each Earth half
 * so the planet retains believable planetary depth and crust/mantle strata when split.
 */
export function createFractureCapGeometry(
  side = 'left',
  radius = 2.0,
  heightSegments = 96,
  radialRings = 10
) {
  const positions = [];
  const uvs = [];
  const indices = [];

  // Build ordered perimeter points tracing front seam (N -> S) then back seam (S -> N)
  const perimeter = [];
  for (let i = 0; i <= heightSegments; i++) {
    const theta = (i / heightSegments) * Math.PI;
    const phi = Math.PI * 0.5 + getSeamAngleOffset(theta, false);
    perimeter.push({
      x: -Math.cos(phi) * Math.sin(theta) * radius,
      y: Math.cos(theta) * radius,
      z: Math.sin(phi) * Math.sin(theta) * radius,
    });
  }
  for (let i = heightSegments - 1; i >= 1; i--) {
    const theta = (i / heightSegments) * Math.PI;
    const phi = Math.PI * 1.5 + getSeamAngleOffset(theta, true);
    perimeter.push({
      x: -Math.cos(phi) * Math.sin(theta) * radius,
      y: Math.cos(theta) * radius,
      z: Math.sin(phi) * Math.sin(theta) * radius,
    });
  }

  const ringCount = perimeter.length;
  const insetDir = side === 'left' ? -1 : 1; // Slight rocky recession into each half

  // Center core vertex
  positions.push(insetDir * 0.015, 0, 0);
  uvs.push(0.5, 0.5);

  // Concentric rings from inner core (r = 1/radialRings) to exact outer jagged crust edge (r = 1)
  for (let r = 1; r <= radialRings; r++) {
    const t = r / radialRings;
    const isOuterEdge = r === radialRings;

    for (let i = 0; i < ringCount; i++) {
      const p = perimeter[i];
      // Rocky relief inside the cut plane, pinned strictly to 0 at the outer crust seam
      const relief = isOuterEdge
        ? 0
        : (Math.sin(p.y * 5.2 + p.z * 4.1) * 0.045 +
            Math.cos(p.y * 12.7 - p.z * 9.3) * 0.022) *
          Math.sin(t * Math.PI);

      const x = p.x * t + insetDir * (0.015 * (1 - t) + relief);
      const y = p.y * t;
      const z = p.z * t;

      positions.push(x, y, z);
      // UVs store normalized radius from center in [0..1] for crust/mantle shading
      uvs.push(0.5 + (z / (radius * 2)) * t, 0.5 + (y / (radius * 2)) * t);
    }
  }

  // Center fan triangles
  for (let i = 0; i < ringCount; i++) {
    const next = (i + 1) % ringCount;
    const v1 = 1 + i;
    const v2 = 1 + next;
    if (side === 'left') {
      indices.push(0, v2, v1);
    } else {
      indices.push(0, v1, v2);
    }
  }

  // Ring quad strips
  for (let r = 1; r < radialRings; r++) {
    const currStart = 1 + (r - 1) * ringCount;
    const nextStart = 1 + r * ringCount;
    for (let i = 0; i < ringCount; i++) {
      const next = (i + 1) % ringCount;
      const a = currStart + i;
      const b = currStart + next;
      const c = nextStart + next;
      const d = nextStart + i;
      if (side === 'left') {
        indices.push(a, b, c, a, c, d);
      } else {
        indices.push(a, c, b, a, d, c);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a curved ribbon strip directly along the front jagged fracture meridian
 * for the progressive glowing crack effect before full separation.
 */
export function createCrackRibbonGeometry(radius = 2.008, heightSegments = 128, halfWidthRad = 0.045) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= heightSegments; i++) {
    const v = i / heightSegments;
    const theta = v * Math.PI;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);
    const phiCenter = Math.PI * 0.5 + getSeamAngleOffset(theta, false);

    // Taper width near poles to avoid pinching
    const w = halfWidthRad * (0.25 + 0.75 * Math.sin(theta));
    const phiLeft = phiCenter - w;
    const phiRight = phiCenter + w;

    positions.push(
      -Math.cos(phiLeft) * sinTheta * radius,
      cosTheta * radius,
      Math.sin(phiLeft) * sinTheta * radius
    );
    uvs.push(0, v);

    positions.push(
      -Math.cos(phiRight) * sinTheta * radius,
      cosTheta * radius,
      Math.sin(phiRight) * sinTheta * radius
    );
    uvs.push(1, v);
  }

  for (let i = 0; i < heightSegments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b, b, c, d);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}