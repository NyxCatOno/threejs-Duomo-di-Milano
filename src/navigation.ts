import { apostle } from './bartolomeo.ts';
import { spiralHeight, stairWall, flight } from './scala.ts';
import { PerspectiveCamera, Vector3, Vector2, MathUtils } from 'three/webgpu';
import { eye, inPlan, under } from './levels.ts';
import { cityBlocked } from './streets.ts';
import { pillars } from './interior.ts';
import { route } from './itinerary.ts';
import type { View } from './views.ts';
const { clamp } = MathUtils;
export function floor(x: number, d: number, y: number) {
  const a = Math.abs(x);
  if (x > 8 && x < 10 && d >= 3 && d <= 12.6) return (-(d - 3) * 5.1) / 9.6;
  if (x < -12 && x > -14 && d >= 99 && d <= 109) return -(d - 99) * 0.51;
  if (y < -1.8 && under(x, d) && d < -2.2) {
    const radius = Math.max(a, Math.abs(d + 13), (a + Math.abs(d + 13)) * 0.7071);
    return -5.1 + (radius < 3.6 ? 0 : clamp((-2.2 - d) * 0.721, 0, 0.69));
  }
  if (y < -1.8 && (under(x, d) || (d >= 99 && d < 111 && x >= -14 && x <= -9))) return -5.1;
  const tread = spiralHeight(x, d, y);
  if (tread !== undefined) return tread;
  if (Math.abs(d - flight) < 0.96 && x >= -21.9 && x < -9.39 && y >= 29)
    return 31 + ((x + 21.9) * 16.25) / 12.512;
  if (!inPlan(x, d)) {
    if (a < 34 && d <= 0 && d >= -8.4) return clamp((d + 4.95) * 0.263, -0.9, 0);
    return -0.9;
  }
  if (y > 28.1) {
    if (d < 78.4) {
      if (a < 9.65) return a < 1.1 ? 47.72 : 47.54 - (a - 1) * 0.038;
      if (a < 19.21) return 37.2;
      return 31;
    }
    if (d < 116.8 && Math.abs(d - 97.6) > 9.6) return 32.55;
    if (d >= 116.8 && a > 20) return 32.09;
    if (d >= 116.8 && Math.max(a, d - 136, (a + d - 136) / Math.SQRT2) > 9.6) return 32.12;
    return 47.29;
  }
  if (d > 108.24 && d < 113.34 && a < 4.91)
    return 1.08 + Math.min(0.48, (d - 108.24) * 0.46, (113.34 - d) * 0.46, (4.91 - a) * 0.55);
  return d > 106 && d < 132 && a < 8.5
    ? Math.min(1.08, (d - 106) * 0.73, (132 - d) * 0.73, (8.5 - a) * 0.72)
    : 0;
}
export function blocked(x: number, d: number, y: number) {
  const a = Math.abs(x);
  if (y < -1.65 && d > 117.99) {
    if (d < 118.82) return a > 0.82;
    const radius = Math.abs(d - 122);
    return a > 3.49 || radius > 3.51 || radius + a > 5.28 || (a < 1.81 && d > 122.43);
  }
  if (y < -1.65 && d < -5) {
    const radius = Math.max(a, Math.abs(d + 13), (a + Math.abs(d + 13)) * 0.7071);
    return radius > 8.15 || radius < 3.93;
  }
  if (y < -1.65) return !(under(x, d) || (d >= 99 && d <= 110 && x >= -14 && x <= -9));
  if (stairWall(x, d, y)) return true;
  if (spiralHeight(x, d, y) !== undefined) return false;
  if (y > 28) return !inPlan(x, d) || d < 2.4 || (Math.abs(d - 97.6) < 11 && a < 11);
  if (d > -3.48 && d < 2.05 && a > 1.95 && a < 33.91) return true;
  if (d > 0 && a < 47) {
    if (Math.abs(x - apostle.x) < 0.82 && Math.abs(d - apostle.d) < 0.77) return true;
    if (a > 27.95 && a < 34 && d < 79.8) return true;
    if (a > 27.95 && a < 34 && d > 115 && d < 136.9) return true;
    if (d > 116.58 && d < 136.12 && a > 18.45 && a < 20.45) return true;
    if (x > 31.71 && x < 40.3 && d > 80.1 && d < 82.12) return true;
    if (d > 76.17 && d < 80.36 && a > 28 && a < 46) return true;
    if (d > 114.95 && d < 119.2 && a > 28 && a < 46) return true;
    if (d >= 78 && d < 117 && a >= 39.91 && a < 46) return true;
    if (
      d > 135 &&
      d < 159 &&
      ((a > 18 && a < 22 && d < 145) ||
        (a > 18 && a < 31 && d < 137) ||
        Math.abs(a + d - 164) < 2.36 ||
        (d > 153 && a < 10))
    )
      return true;
    if (d > 9.38 && d < 75.9 && a > 1.99 && a < 8.47) return true;
    if (Math.hypot(a - 9.6, d - 107.2) < 2.56) return true;
    if (a < 2.79 && d > 109.8 && d < 117.64) return true;
    if (pillars.some(([u, r, z]) => (x - u) ** 2 + (d + z) ** 2 < (r * 1.38 + 0.16) ** 2)) return true;
  }
  return x < -260 || x > 207 || d > 235 || d < -200 || cityBlocked(x, -d);
}
export function controls(camera: PerspectiveCamera, canvas: HTMLCanvasElement) {
  const pos = camera.position;
  const keys = new Set<string>(),
    stick = new Vector2(),
    velocity = new Vector3();
  let subject: { id: number; heading: number; x: number; z: number; yaw: number } | undefined;
  let sensor = 0;
  let surface = 0;
  let stride = 0;
  let sway = 0;
  let touring = false;
  let arcade = false;
  let targetPoint: Vector2 | undefined;
  const motion = { walking: 100, flight: 100, sensitivity: 100, sway: 100 };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = new Vector3();
  function stopRoute() {
    subject = undefined;
    touring = false;
    targetPoint = undefined;
  }
  function enter() {
    reset();
    arcade = walking && Math.abs(pos.z - 49) < 5.95 && pos.x < -49 && pos.x > -155.7;
    if (arcade) {
      touring = true;
      targetPoint = new Vector2(-157, 49);
      return true;
    }
    arcade = false;
    if (!walking || pos.z < 8.5 || pos.z > 95 || Math.abs(pos.x) > 49.5) return false;
    touring = true;
    targetPoint = new Vector2(0, 8.4);
    return true;
  }
  function groundPoint(x: number, y: number) {
    if (!walking) return;
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    const ray = new Vector3(
      ((x - rect.left) * 2) / rect.width - 1,
      1 - ((y - rect.top) * 2) / rect.height,
      0.5,
    )
      .unproject(camera)
      .sub(pos)
      .normalize();
    if (ray.y >= -0.005) return;
    const len = Math.min(56, (surface - pos.y) / ray.y);
    if (len < 0.45) return;
    targetPoint = new Vector2(pos.x + ray.x * len, pos.z + ray.z * len);
    touring = false;
  }
  let walking = false,
    mm = 28,
    vertical = false,
    zoom = 1,
    deltaZoom = 0,
    pitch = 0,
    yaw = 0,
    lift = 0;
  function reset() {
    stopRoute();
    keys.clear();
    stick.set(0, 0);
    velocity.setScalar(0);
    lift = 0;
    deltaZoom = 0;
  }
  camera.rotation.order = 'YXZ';
  function go(v: View, frameHeight = 0) {
    sensor = frameHeight;
    reset();
    pos.set(...v.p);
    surface = floor(pos.x, -pos.z, pos.y - eye);
    sway = 0;
    camera.lookAt(...v.target);
    yaw = camera.rotation.y;
    pitch = camera.rotation.x;
    mm = v.mm;
    zoom = 1;
    walking =
      Math.abs(pos.y - eye - floor(pos.x, -pos.z, pos.y - eye)) < 0.03 &&
      !blocked(pos.x, -pos.z, pos.y - eye);
  }
  // Preserve the authored portrait and full-length compositions as the models
  // walk around the square. Manual navigation always takes over immediately.
  function portrait(id: number, seconds: number) {
    const first = route(id, 0);
    subject = { id, heading: first.heading, x: pos.x - first.x, z: pos.z - first.z, yaw };
    follow(seconds);
  }
  function follow(seconds: number) {
    if (!subject) return;
    const current = route(subject.id, seconds);
    const angle = current.heading - subject.heading;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    pos.x = current.x + subject.x * c + subject.z * s;
    pos.z = current.z + subject.z * c - subject.x * s;
    yaw = subject.yaw + angle;
  }
  function toggle() {
    if (!walking) {
      const level = floor(pos.x, -pos.z, pos.y - eye);
      if (blocked(pos.x, -pos.z, level)) return false;
      pos.y = level + eye;
      surface = level;
      sway = 0;
    }
    walking = !walking;
    reset();
    return true;
  }
  const drag = new Map<number, Vector2>();
  let tap: Vector2 | undefined;
  canvas.onpointerup = (e) => {
    if (tap && drag.size === 1 && e.button === 0) groundPoint(e.clientX, e.clientY);
    tap = undefined;
  };
  canvas.onpointercancel = () => {
    tap = undefined;
  };
  canvas.onpointerdown = (e) => {
    subject = undefined;
    tap = drag.size === 0 ? new Vector2(e.clientX, e.clientY) : undefined;
    canvas.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, new Vector2(e.clientX, e.clientY));
  };
  canvas.onlostpointercapture = (e) => drag.delete(e.pointerId);
  canvas.onpointermove = (e) => {
    const prev = drag.get(e.pointerId);
    if (!prev) return;
    const now = new Vector2(e.clientX, e.clientY);
    if (tap && now.distanceTo(tap) > 5) tap = undefined;
    if (drag.size === 1) {
      const f = ((1.97 * motion.sensitivity) / 100 / innerHeight / zoom) * Math.min(1, 32 / mm);
      yaw -= (now.x - prev.x) * f;
      pitch = clamp(pitch - (now.y - prev.y) * f, -1.567, 1.567);
    } else {
      const other = [...drag.values()].find((v) => v !== prev)!;
      mm = clamp((mm * now.distanceTo(other)) / Math.max(1, prev.distanceTo(other)), 12, 180);
    }
    prev.copy(now);
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    stopRoute();
    deltaZoom = clamp(deltaZoom - e.deltaY * 0.003, -1.7, 1.7);
  };
  window.addEventListener('blur', reset);
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  function step(dt: number, seconds = 0, population = 0) {
    const axis = (a: string, b: string) => Number(keys.has('Key' + a)) - Number(keys.has('Key' + b));
    const fast = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = walking
      ? ((fast ? 4.9 : touring ? 2.4 : 1.69) * motion.walking) / 100
      : ((fast ? 35 : 7.9) * motion.flight) / 100;
    const forward =
        axis('W', 'S') +
        Number(keys.has('ArrowUp')) -
        Number(keys.has('ArrowDown')) -
        stick.y +
        deltaZoom,
      side = axis('D', 'A') + stick.x;
    const dz = forward * (walking ? 1 : Math.cos(pitch));
    target.set(
      side * Math.cos(yaw) - dz * Math.sin(yaw),
      walking ? 0 : axis('E', 'Q') + lift + forward * Math.sin(pitch),
      -side * Math.sin(yaw) - dz * Math.cos(yaw),
    );
    if (Math.abs(side) + Math.abs(forward) > 0.001) stopRoute();
    if (subject) {
      if (subject.id >= population || lift || axis('E', 'Q')) subject = undefined;
      else follow(seconds);
    }
    if (targetPoint) {
      const dx = targetPoint.x - pos.x,
        dz = targetPoint.y - pos.z;
      const distance = Math.hypot(dx, dz);
      if (touring && !arcade && targetPoint.y > 0 && distance < 0.65) targetPoint.set(0, -12);
      else if (distance < 0.16) stopRoute();
      else {
        target
          .set(dx, 0, dz)
          .normalize()
          .multiplyScalar(Math.min(1, (distance * 7) / speed));
        if (touring && drag.size === 0) {
          const rotation = Math.atan2(-dx, -dz);
          const turn = Math.atan2(Math.sin(rotation - yaw), Math.cos(rotation - yaw));
          yaw += turn * (1 - Math.exp(-dt * 3.5));
          pitch = MathUtils.damp(
            pitch,
            arcade
              ? Math.max(0.235, (1 - distance / 22) * 1.18)
              : pos.z > 7
                ? Math.min(0.242, pos.z * 0.012)
                : pos.z > 0
                  ? 0.056
                  : 0.17,
            3,
            dt,
          );
        }
      }
    }
    target.clampLength(0, 1).multiplyScalar(speed / zoom);
    velocity.lerp(target, 1 - Math.exp(-dt * 13));
    deltaZoom *= Math.exp(-dt * 7);
    const startX = pos.x,
      startZ = pos.z;
    if (walking) {
      const count = Math.max(1, Math.ceil((velocity.length() * dt) / 0.14));
      for (let j = 0; j < count; j += 1) {
        (['x', 'z'] as const).forEach((k) => {
          const old = pos[k];
          pos[k] += (velocity[k] * dt) / count;
          const next = floor(pos.x, -pos.z, surface);
          if (blocked(pos.x, -pos.z, next) || Math.abs(next - surface) > 0.54) {
            pos[k] = old;
            velocity[k] = 0;
          } else surface = next;
        });
      }
      const travel = Math.hypot(pos.x - startX, pos.z - startZ);
      if (travel < 1e-6 && dt > 0 && target.lengthSq() > 0) stopRoute();
      stride += travel * (fast ? 4.95 : 7.75);
      sway = MathUtils.damp(
        sway,
        travel > 0.0001 && !reduced ? (0.024 * motion.sway) / 100 : 0,
        13,
        dt,
      );
      pos.y = surface + eye + sway * Math.sin(stride);
    } else {
      pos.addScaledVector(velocity, dt);
      pos.y = clamp(pos.y, -4.87, 312);
      pos.x = clamp(pos.x, -322, 322);
      pos.z = clamp(pos.z, -327, 287);
    }
    zoom = MathUtils.damp(zoom, keys.has('KeyZ') ? 2.6 : 1, 13, dt);
    camera.rotation.set(vertical ? 0 : pitch, yaw, 0, 'YXZ');
    camera.fov =
      (2 *
        Math.atan(
          (sensor ? sensor / (2 * mm) : (10.125 / mm) * Math.max(1, 1.44 / camera.aspect)) / zoom,
        ) *
        180) /
      Math.PI;
    camera.updateProjectionMatrix();
    if (vertical) {
      camera.projectionMatrix.elements[9] =
        Math.tan(clamp(pitch, -1.04, 1.04)) * camera.projectionMatrix.elements[5];
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    return Math.hypot(pos.x - startX, pos.z - startZ) > 0.0001;
  }
  return {
    go,
    portrait,
    motion,
    step,
    toggle,
    enter,
    get touring() {
      return touring;
    },
    get distance() {
      return targetPoint
        ? Math.hypot(targetPoint.x - pos.x, targetPoint.y - pos.z) +
            (touring && !arcade && targetPoint.y > 0 ? 20.4 : 0)
        : 0;
    },
    get position() {
      return pos;
    },
    keys,
    stick,
    reset,
    get walking() {
      return walking;
    },
    get mm() {
      return mm;
    },
    set lens(val: number) {
      mm = val;
    },
    set rise(val: number) {
      lift = val;
    },
    set correct(val: boolean) {
      vertical = val;
    },
  };
}
