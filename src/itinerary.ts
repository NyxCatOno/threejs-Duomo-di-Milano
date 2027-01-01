// Four visitors per circuit and lane. Keep the original first 24 portrait locations.
export const capacity = 192; // All distances are in metres.
// The circuits avoid the steps (z <= 8.4), lamps and Vittorio Emanuele monument.
const circuits = [
  // centre X, Z, straight half-length, turn radius, bearing, initial offset
  [0, 16.1, 13, 3.7, 0.025, -3.9],
  [-27, 30, 13, 4.1, -1.42, 10.2],
  [1, 29.8, 13, 5.3, -0.048, 6.4],
  [27.5, 30, 13.1, 4.5, 1.44, 1],
  [-7, 56, 23, 5.6, 0.048, -11],
  [1, 73, 27.5, 6, -0.029, -24],
];
const promenade = [
  [-41, 48, 31, 4.1, -1.565, 13],
  [41, 49, 31, 4.1, 1.565, -17],
  [-25, 103, 14, 4.2, 1.56, 8],
  [25, 103, 14, 4.2, -1.56, 2],
  [-1, 133, 39, 5.7, -0.037, 13],
  [0, 152, 38, 5.7, 0.024, -25],
];
const { PI, sin, cos } = Math;
const wrap = (n: number, period: number) => ((n % period) + period) % period;
const ramp = (t: number) => {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
};

const tracks = Array.from({ length: capacity }, (_, id) => {
  const lane = Math.floor(id / 24);
  const lines = lane % 2 ? promenade : circuits;
  const [cx, cz, straight, r, bearing, offset] = lines[id % circuits.length];
  const radius = r - [0, 0.96, 1.92, 2.88][lane >> 1];
  const length = 2 * straight + PI * radius;
  const into = (id % 3 === 1 ? -1 : 1) * (lane & 2 ? -1 : 1);
  const start =
    straight + offset + (Math.floor((id % 24) / circuits.length) * length) / 2 + lane * 5.77;
  return { cx, cz, straight, radius, length, into, start, bearing, dx: cos(bearing), dz: sin(bearing) };
});

// Sample the same circuit for a visitor and each shoe, including the tight inner bends.
export function locate(
  id: number,
  distance: number,
  target: { x: number; z: number; heading: number },
) {
  const { cx, cz, straight, radius, length, into, start, bearing, dx, dz } = tracks[id];
  const s = wrap(start + distance * into, length * 2);
  const k = s >= length ? -1 : 1;
  const u = s % length;
  const turn = Math.max(0, (u - 2 * straight) / radius);
  const a = k * (Math.min(u - straight, straight) + radius * sin(turn));
  const b = -k * radius * cos(turn);
  const heading = PI / 2 - bearing - turn + (k * into < 0 ? PI : 0);
  target.x = cx + a * dx - b * dz;
  target.z = cz + a * dz + b * dx;
  target.heading = heading;
}

export function route(id: number, seconds: number) {
  const circuit = id % circuits.length;
  const period = 17 + circuit * 1.63;
  const pause = 3.3 + (circuit % 4) * 0.66;
  const walk = period - pause;
  const pace = 1.1 + (circuit % 5) * 0.081;
  const phase = (id * 7.07 + 3.2) % period;
  // Integrate a 0.8 s linear velocity ramp on either end, even across a long frame.
  const integrate = (t: number) => {
    // Reuse the same quotient for the lap and remainder. At an exact floating
    // point boundary, % and floor(t / period) may disagree by an entire lap.
    const laps = Math.floor(t / period);
    const x = t - laps * period;
    const rest = Math.max(0, walk - x);
    let travelled = x - 0.4;
    if (x < 0.8) travelled = (x * x) / 1.6;
    if (rest < 0.8) travelled = walk - 0.8 - (rest * rest) / 1.6;
    return (laps * (walk - 0.8) + travelled) * pace;
  };
  const elapsed = seconds + phase;
  const origin = integrate(phase);
  const distance = integrate(elapsed) - origin;
  const lap = Math.floor(elapsed / period);
  const x = elapsed - lap * period;
  const stride = Math.max(0, Math.min(1, x / 0.8, (walk - x) / 0.8));
  const observe = ramp((x - walk + 0.5) / 1.21) * ramp((period - x) / 0.92);
  const departing = x < walk / 2;
  const stop = (lap + Number(!departing)) * (walk - 0.8) * pace - origin;
  const path = {
    x: 0,
    z: 0,
    heading: 0,
    stride,
    observe,
    distance,
    pace,
    stop,
    departing,
    elapsedStop: x - walk,
    pause,
    lap,
  };
  locate(id, distance, path);
  return path;
}

// Plant for half a cycle. The return foot accelerates out of toe-off and
// matches the ground velocity again at heel strike. Solve both links in the sagittal plane.
export function stepAt(cycle: number, amplitude: number, length: number, height: number) {
  const phase = wrap(cycle, 1);
  const f = Math.max(0, 2 * phase - 1);
  const lift = sin(PI * f) ** 2 * amplitude;
  const forward = length * (0.25 - phase + ramp(f)) * amplitude;
  const down = height - 0.09 - lift * 0.125;
  const reach = Math.min(0.84499, Math.hypot(down, forward));
  const angle = Math.acos((reach ** 2 + 0.425 ** 2 - 0.42 ** 2) / (2 * reach * 0.425));
  const bend = PI - Math.acos((0.425 ** 2 + 0.42 ** 2 - reach ** 2) / (2 * 0.425 * 0.42));
  const hip = -Math.atan2(forward, down) - angle;
  return { hip, bend, ankle: -hip - bend + lift * (0.55 - f) * 1.6, forward, lift };
}
