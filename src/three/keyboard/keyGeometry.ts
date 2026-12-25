import { MathUtils, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export interface KeycapShape {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly gap: number;
  readonly radius: number;
  readonly taper: number;
  readonly dish: number;
}

function buildKeycapGeometry(shape: KeycapShape): BufferGeometry {
  const width = Math.max(shape.width - shape.gap, 0.12);
  const depth = Math.max(shape.depth - shape.gap, 0.12);
  const height = shape.height;
  const radius = Math.min(shape.radius, width * 0.38, depth * 0.38, height * 0.45);

  const rounded = new RoundedBoxGeometry(width, height, depth, 4, radius);
  const positions = rounded.attributes.position;
  const topY = height / 2;
  const topHalfWidth = (width * shape.taper) / 2;
  const topHalfDepth = (depth * shape.taper) / 2;

  for (let i = 0; i < positions.count; i += 1) {
    let x = positions.getX(i);
    let y = positions.getY(i);
    let z = positions.getZ(i);

    const heightRatio = MathUtils.clamp((y + height / 2) / height, 0, 1);
    const taper = 1 - (1 - shape.taper) * heightRatio;
    x *= taper;
    z *= taper;

    if (y > topY - 0.01) {
      const radial = Math.hypot(x / topHalfWidth, z / topHalfDepth);
      const scoop = MathUtils.clamp(1 - radial / 0.94, 0, 1);
      y -= shape.dish * scoop * scoop;
    }

    positions.setXYZ(i, x, y, z);
  }
  positions.needsUpdate = true;

  const merged = mergeVertices(rounded, 1e-4);
  merged.computeVertexNormals();
  rounded.dispose();
  return merged;
}

export class KeycapGeometryLibrary {
  readonly #cache = new Map<string, BufferGeometry>();

  get(shape: KeycapShape): BufferGeometry {
    const key = [
      shape.width,
      shape.depth,
      shape.height,
      shape.gap,
      shape.radius,
      shape.taper,
      shape.dish,
    ]
      .map((value) => value.toFixed(3))
      .join(':');

    let geometry = this.#cache.get(key);
    if (!geometry) {
      geometry = buildKeycapGeometry(shape);
      this.#cache.set(key, geometry);
    }
    return geometry;
  }

  dispose(): void {
    for (const geometry of this.#cache.values()) geometry.dispose();
    this.#cache.clear();
  }
}
