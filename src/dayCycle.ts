import { getTimes } from 'suncalc';
const zone = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const local = (d: Date) =>
  zone
    .format(d)
    .split(':')
    .reduce((v, part, i) => v + Number(part) / 60 ** i, 0);
let cached = '',
  sunrise = 6,
  sunset = 18;
export function daylight(day: string) {
  if (cached !== day) {
    const times = getTimes(new Date(day + 'T12:00:00Z'), 45.4642, 9.1919);
    sunrise = local(times.sunrise!);
    sunset = local(times.sunset!);
    cached = day;
  }
  return { sunrise, sunset };
}
// Convert through a continuous solar phase to split each cycle equally, even in winter.
export function advanceSun(day: string, hour: number, seconds: number, period = 300) {
  const { sunrise, sunset } = daylight(day);
  const light = sunset - sunrise;
  const elapsed = (hour - sunrise + 24) % 24;
  const phase = elapsed < light ? elapsed / light : 1 + (elapsed - light) / (24 - light);
  const next = (phase + (2 * seconds) / period) % 2;
  return ((next < 1 ? sunrise + next * light : sunset + (next - 1) * (24 - light)) + 24) % 24;
}
