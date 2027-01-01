import * as T from 'three/webgpu';
import { random } from './masonry.ts';
import { rainClock, raining } from './materials.ts';
import { inPlan, under } from './levels.ts';

export function precipitation(scene: T.Scene) {
  const streams = new T.BufferGeometry();
  const traces = new Float32Array(14 * 24 * 6);
  streams.setAttribute('position', new T.BufferAttribute(traces, 3));
  const water = new T.LineSegments(
    streams,
    new T.LineBasicMaterial({ transparent: true, opacity: 0.36, color: 0xc5dbe2, depthWrite: false }),
  );
  water.frustumCulled = false;
  scene.add(water);
  const drops = Float32Array.from({ length: 4800 * 3 }, () => random() * 60 - 30);
  const geometry = new T.BufferGeometry();
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      size: 0.048,
      color: 0xe4f0ff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  const fall = new Float32Array(drops.length);
  geometry.setAttribute('position', new T.BufferAttribute(fall, 3));
  points.frustumCulled = false;
  scene.add(points);
  return (p: T.Vector3, weather: number, dt: number) => {
    rainClock.value = (rainClock.value + dt) % 10000;
    raining.value = Number(weather === 4);
    water.visible = weather === 4;
    if (water.visible) {
      for (let i = 0; i < 14 * 24; i += 1) {
        const dr = (i % 24) * 0.018;
        const lane = Math.floor(i / 24);
        const s = lane < 7 ? -1 : 1;
        const z = -11.2 - (lane % 7) * 9.6;
        const speed = 1.83 + 0.17 * Math.sin(rainClock.value * 2.73 + lane);
        const u = (dr + rainClock.value * 0.843) % 0.432;
        const a = u * 4.98;
        const b = a + 0.076;
        traces.set(
          [
            s * (34.66 + speed * a),
            28.26 - 4.905 * a * a,
            z + 0.037 * Math.sin(a * 21),
            s * (34.66 + speed * b),
            28.26 - 4.905 * b * b,
            z + 0.037 * Math.sin(b * 21),
          ],
          i * 6,
        );
      }
      streams.attributes.position.needsUpdate = true;
    }
    points.visible = weather === 4 || weather === 6;
    if (!points.visible) return;
    const snow = weather === 6;
    points.material.size = snow ? 0.067 : 0.034;
    for (let i = 0; i < drops.length; i += 3) {
      drops[i + 1] -= dt * (snow ? 1.91 : 18.2);
      if (drops[i + 1] < -30) drops[i + 1] += 60;
      const x = p.x + drops[i] + (snow ? Math.sin(drops[i + 1] * 0.32) : 0),
        z = p.z + drops[i + 2],
        y = p.y + drops[i + 1];
      fall[i] = x;
      fall[i + 1] =
        y < 0 || (inPlan(x, -z) && y < 48) || (Math.hypot(x, z + 97.6) < 13 && y < 109) ? -200 : y;
      fall[i + 2] = z;
    }
    geometry.attributes.position.needsUpdate = true;
  };
}

export function ambience() {
  let context: AudioContext | undefined;
  let master: GainNode,
    wind: GainNode,
    rain: GainNode,
    step: GainNode,
    room: GainNode,
    street: StereoPannerNode;
  let stride = 0;
  function start() {
    const ctx = new AudioContext();
    context = ctx;
    master = ctx.createGain();
    master.gain.value = 0.3;
    master.connect(ctx.destination);
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
    const reverb = ctx.createConvolver();
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < data.length; i += 1)
        data[i] = (random() * 2 - 1) * (1 - i / data.length) ** 3;
    }
    reverb.buffer = impulse;
    room = ctx.createGain();
    reverb.connect(room).connect(master);
    const sound = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const data = sound.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = random() * 2 - 1;
    const noise = (hz: number) => {
      const source = ctx.createBufferSource();
      source.buffer = sound;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = hz;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain);
      source.start();
      return gain;
    };
    street = ctx.createStereoPanner();
    street.connect(master);
    wind = noise(290);
    wind.connect(street);
    rain = noise(3800);
    rain.connect(master);
    step = noise(850);
    step.connect(master);
    step.connect(reverb);
  }
  return {
    async toggle() {
      if (!context) start();
      else if (context.state === 'running') {
        await context.suspend();
        return false;
      }
      await context!.resume();
      return true;
    },
    update(p: T.Vector3, yaw: number, walking: boolean, weather: number, dt: number) {
      if (context?.state !== 'running') return;
      const now = context.currentTime;
      const inside = (inPlan(p.x, -p.z) && p.y < 42) || (p.y < 0 && under(p.x, -p.z));
      room.gain.setTargetAtTime(inside ? 0.89 : 0.04, now, 0.36);
      street.pan.setTargetAtTime(Math.sin(yaw) * 0.51, now, 0.32);
      wind.gain.setTargetAtTime(inside ? 0.014 : 0.114 + Math.max(0, p.y) * 0.001, now, 0.42);
      rain.gain.setTargetAtTime(weather === 4 ? (inside ? 0.021 : 0.19) : 0, now, 0.21);
      stride -= dt;
      if (walking && stride <= 0) {
        stride = 0.51;
        step.gain.setValueAtTime(0.39, now);
        step.gain.exponentialRampToValueAtTime(0.00001, now + 0.18);
      }
    },
  };
}
