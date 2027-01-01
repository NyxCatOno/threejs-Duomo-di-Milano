import { capacity } from './itinerary.ts';
import {
  streetLight,
  shopLight,
  pavingDetail,
  filterStoneAndGlass,
  reliefGain,
  glassGain,
  lanternGain,
} from './materials.ts';
import type { createEngine } from './engine.ts';

export const profiles = ['Performance', 'High', 'Ultra', 'Cinematic', 'Balanced'];
export const preset = [
  { height: 1140, shadow: 1024, detail: 49, scale: 95 },
  { height: 1080, shadow: 2048, detail: 95, scale: 100 },
  { height: 1440, shadow: 3072, detail: 165, scale: 100 },
  { height: 2160, shadow: 4096, detail: 400, scale: 100 },
  { height: 1080, shadow: 1536, detail: 72, scale: 100 },
];
export const accents = {
  street: 100,
  shop: 100,
  granite: 100,
  relief: 100,
  glass: 100,
  lantern: 100,
  occlusion: 100,
  glow: 100,
  mirror: true,
  haze: 100,
  filter: 8,
};
export const movement = { walking: 100, flight: 100, sensitivity: 100, sway: 100 };
export const visitorsDefault = {
  people: capacity / 2,
  speed: 100,
  look: true,
  pedestrians: true,
  portraits: 24,
};
export function quality(e: Awaited<ReturnType<typeof createEngine>>) {
  let config = {
    mode: innerWidth < 740 ? 0 : 2,
    scale: 0,
    shadow: 0,
    detail: 0,
    ...visitorsDefault,
    ...accents,
    ...movement,
    auto: true,
    stats: false,
    cycle: 300,
    extended: true,
  };
  try {
    const saved = JSON.parse(localStorage.getItem('milano.render') || '{}');
    if (
      [0, 1, 2, 3, 4].includes(saved.mode) &&
      [0, 1024, 1536, 2048, 3072, 4096].includes(saved.shadow) &&
      saved.scale >= 0 &&
      saved.scale <= 150 &&
      saved.detail >= 0 &&
      saved.detail <= 400
    ) {
      const numeric = (key: string, fallback: number, max: number) =>
        Number.isFinite(saved[key]) ? Math.max(0, Math.min(max, Math.round(saved[key]))) : fallback;
      config = {
        ...config,
        mode: saved.mode,
        shadow: saved.shadow,
        detail: Number(saved.detail),
        scale: Number(saved.scale),
        auto: saved.auto !== false,
        stats: saved.stats === true,
        people: numeric('people', visitorsDefault.people, capacity),
        pedestrians: saved.pedestrians !== false,
        portraits: Math.max(8, numeric('portraits', 24, 60)),
        cycle: [150, 300, 600, 1200, 86400].includes(saved.cycle) ? saved.cycle : 300,
        extended: saved.extended !== false,
        speed: numeric('speed', 100, 160),
        look: saved.look !== false,
        mirror: saved.mirror !== false,
        glass: numeric('glass', 100, 180),
        lantern: numeric('lantern', 100, 180),
        street: numeric('street', 100, 180),
        shop: numeric('shop', 100, 180),
        granite: numeric('granite', 100, 180),
        relief: numeric('relief', 100, 180),
        occlusion: numeric('occlusion', 100, 180),
        glow: numeric('glow', 100, 180),
        haze: numeric('haze', 100, 180),
        filter: [1, 2, 4, 8, 16].includes(saved.filter) ? saved.filter : 8,
        walking: Math.max(25, numeric('walking', 100, 200)),
        flight: Math.max(25, numeric('flight', 100, 200)),
        sensitivity: Math.max(25, numeric('sensitivity', 100, 200)),
        sway: numeric('sway', 100, 150),
      };
    }
  } catch {
    /* Storage may be disabled. */
  }
  // A fixed-quality review URL should leave the visitor's usual profile alone.
  const review = new URLSearchParams(location.search).get('fixed') === '1';
  if (review)
    Object.assign(config, { ...accents, ...movement, auto: false, scale: 100, shadow: 0, detail: 0 });
  let average = 16,
    adaptive = 1,
    frames = 0,
    last = 0;
  // Resizing clears the presented canvas. Settings, window events and the
  // adaptive controller only request a change. Commit it before the next
  // camera step so that the new projection and its pixels land together.
  let pendingSize = true;
  function requestResize() {
    pendingSize = true;
  }
  function prepareFrame() {
    if (!pendingSize || innerWidth < 1 || innerHeight < 1) return;
    pendingSize = false;
    const budget = preset[config.mode];
    const ratio = Math.min(
      devicePixelRatio,
      budget.height / innerHeight,
      (budget.height * 1.9) / innerWidth,
    );
    e.resize(innerWidth, innerHeight, ratio * (config.scale || budget.scale) * 0.01 * adaptive);
  }
  let appliedSize = '';
  function apply() {
    const shadow = config.shadow || preset[config.mode].shadow;
    const map = e.sun.shadow;
    if (map.mapSize.x !== shadow) {
      map.mapSize.setScalar(shadow);
      map.map?.dispose();
      map.map = null;
      map.needsUpdate = true;
    }
    filterStoneAndGlass(config.filter);
    e.sun.setHaze(config.haze / 100);
    streetLight.value = config.street / 100;
    shopLight.value = config.shop / 100;
    pavingDetail.value = config.granite / 100;
    reliefGain.value = config.relief / 100;
    glassGain.value = config.glass / 100;
    lanternGain.value = config.lantern / 100;
    e.finish(config.occlusion, config.glow, config.mirror);
    // Only scale changes need new render targets. Visitor and input settings
    // must not silently reset the adaptive resolution or reallocate buffers.
    const sizing = [config.mode, config.auto, config.scale].join('|');
    if (sizing !== appliedSize) {
      appliedSize = sizing;
      adaptive = 1;
      frames = 0;
      requestResize();
    }
    if (review) return;
    try {
      localStorage.setItem('milano.render', JSON.stringify(config));
    } catch {
      /* Current visit only. */
    }
  }
  apply();
  function frame(dt: number, now: number) {
    if (dt < 0.25 && dt > 0) average += 0.055 * (dt * 1000 - average);
    frames += 1;
    if (frames > 65 && now - last > 2500) {
      if (config.auto && config.mode !== 3) {
        const prev = adaptive;
        adaptive = Math.max(
          0.68,
          Math.min(1, adaptive + (average > 25 ? -0.08 : average < 18 ? 0.04 : 0)),
        );
        if (prev !== adaptive) requestResize();
      }
      frames = 0;
      last = now;
    }
  }
  return {
    config,
    requestResize,
    prepareFrame,
    apply,
    frame,
    get distance() {
      return config.detail || preset[config.mode].detail;
    },
    get average() {
      return average;
    },
  };
}
