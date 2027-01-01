import * as T from 'three/webgpu';
import { visitorBody, type readPeople } from './visitorMesh.ts';
import { refineVisitor } from './refineVisitor.ts';

type Forms = ReturnType<typeof readPeople>;
export function buildPortrait(forms: Forms, key: number) {
  const material = new T.MeshBasicMaterial();
  const source = visitorBody(key, forms[key % forms.length], material);
  const refined = refineVisitor(source.geometry);
  source.skeleton.dispose();
  source.geometry.dispose();
  material.dispose();
  return refined;
}

export function packPortrait(geometry: T.BufferGeometry) {
  const attributes = Object.entries(geometry.attributes).map(([name, a]) => ({
    name,
    array: a.array,
    size: a.itemSize,
    half: a instanceof T.Float16BufferAttribute,
  }));
  return { indices: geometry.index!.array, attributes };
}

export function unpackPortrait({ indices, attributes }: ReturnType<typeof packPortrait>) {
  const geometry = new T.BufferGeometry();
  for (const { name, array, size, half } of attributes) {
    const attr = half ? new T.Float16BufferAttribute(array, size) : new T.BufferAttribute(array, size);
    geometry.setAttribute(name, attr);
  }
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.userData.eyes = true;
  return geometry;
}

// Request just one build at a time. A camera jump replaces the pending list,
// and every visitor using a given wardrobe entry shares the finished buffers.
export default function portraitCache(forms: Forms) {
  const cache = new Map<number, T.BufferGeometry>();
  const visible = new Set<number>();
  const pending = new Map<number, number>();
  let worker: Worker | undefined;
  let failed = !globalThis.Worker;
  let building = -1;
  const stop = () => {
    worker?.terminate();
    worker = undefined;
    building = -1;
    failed = true;
  };
  function next() {
    if (failed || building !== -1 || !pending.size) return;
    let nearest = Infinity;
    for (const [key, distance] of pending) {
      if (distance < nearest) {
        nearest = distance;
        building = key;
      }
    }
    pending.delete(building);
    try {
      if (!worker) {
        worker = new Worker(new URL('./visitor.worker.ts', import.meta.url), { type: 'module' });
        worker.onerror = stop;
        worker.onmessageerror = stop;
        worker.onmessage = ({ data }) => {
          if (!data) {
            stop();
            return;
          }
          if (!cache.has(building)) cache.set(building, unpackPortrait(data));
          building = -1;
          next();
        };
        // Structured clone the read-only source once, keeping the cathedral's
        // copy available to the stone portrait system on the main thread.
        worker.postMessage(forms);
      }
      worker.postMessage(building);
    } catch {
      stop();
    }
  }
  function get(key: number, distance: number, needed: boolean) {
    visible.add(key);
    const ready = cache.get(key);
    if (ready) {
      if (needed) {
        cache.delete(key);
        cache.set(key, ready);
      }
      return ready;
    }
    // Direct portrait links must have the complete subject on the first draw.
    if (needed && (failed || distance < 4 ** 2)) {
      const geometry = buildPortrait(forms, key);
      cache.set(key, geometry);
      return geometry;
    }
    if (!failed && key !== building)
      pending.set(key, Math.min(pending.get(key) ?? Infinity, distance + (needed ? 0 : 10000)));
    return undefined;
  }
  return {
    begin() {
      visible.clear();
      pending.clear();
    },
    get,
    end() {
      next();
      // Never evict a visible subject, even at maximum density and zoom.
      const limit = Math.max(16, visible.size);
      for (const [key, geometry] of cache) {
        if (cache.size <= limit) break;
        if (visible.has(key)) continue;
        cache.delete(key);
        geometry.dispose();
      }
    },
  };
}
