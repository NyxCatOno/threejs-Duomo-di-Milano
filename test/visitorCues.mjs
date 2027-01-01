import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encounter } from '../src/encounters.ts';
import { capacity, route } from '../src/itinerary.ts';
import { attention } from '../src/visitorAttention.ts';

// At 60 Hz, limit each angle (radians) and gesture weight (0–1) separately.
function smooth(samples, limits) {
  for (const [key, limit] of Object.entries(limits)) {
    for (let i = 1; i < samples.length; i += 1) {
      const jump = Math.abs(samples[i][key] - samples[i - 1][key]);
      assert.ok(jump < limit, `${key} changed by ${jump} at frame ${i}`);
    }
  }
}

test('Visitors look towards the facade and settle their gestures before the next lap', () => {
  const gestures = new Set();
  for (const id of [0, 1, 3, 6, 9, 13, 24, 144, 146, 153, 168]) {
    const { elapsedStop, pause } = route(id, 0);
    const stop = -elapsedStop;
    const at = (time, look = true) => attention(id, time, route(id, time), look);
    const middle = stop + pause / 2;
    const path = route(id, middle);
    const peak = at(middle);
    assert.equal(path.stride, 0);
    assert.ok(peak.interest > 0.95 && peak.pitch > 0.3);
    assert.ok(peak.yaw * Math.sin(Math.atan2(-path.x, -path.z) - path.heading) > 0);
    assert.ok(at(stop).glance * Math.sign(peak.yaw) > 0.03 && Math.abs(peak.glance) < 0.02);
    const off = at(middle, false);
    assert.deepEqual([off.interest, off.pitch, off.point, off.shade], [0, 0, 0, 0]);
    for (const key of ['point', 'shade', 'palm', 'hip']) {
      if (peak[key] > 0.9) gestures.add(key);
    }

    const samples = Array.from({ length: Math.ceil(60 * (pause + 2)) }, (_, i) => {
      const cue = at(stop - 1 + i / 60);
      // A hand change only matters if an arm is raised.
      const lift = cue.hand * (cue.point + cue.shade + cue.palm + cue.hip);
      return { ...cue, lift };
    });
    smooth(samples, {
      yaw: 0.045,
      pitch: 0.016,
      glance: 0.02,
      interest: 0.035,
      nod: 0.008,
      lift: 0.055,
    });
    assert.equal(route(id, stop + pause + 0.01).lap, path.lap + 1);
    const { interest, pitch, point, shade, palm, hip, nod } = at(stop + pause + 0.01);
    assert.deepEqual([interest, pitch, point, shade, palm, hip, nod], [0, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(at(middle), peak);
  }
  assert.deepEqual(gestures, new Set(['point', 'shade', 'palm', 'hip']));
});

const crowd = (time) => Array.from({ length: capacity }, (_, id) => route(id, time));

test('An approaching pair exchange a single wave and a delayed nod, then look ahead again', () => {
  const leader = [];
  const peer = [];
  for (let i = 0; i <= 150; i += 1) {
    const paths = crowd(3 + i / 60);
    leader.push(encounter(0, paths[0], paths, 96));
    peer.push(encounter(48, paths[48], paths, 96));
  }
  for (const samples of [leader, peer]) {
    smooth(samples, { yaw: 0.03, smile: 0.045, wave: 0.05, nod: 0.012 });
    assert.ok(samples.some(({ yaw, smile }) => yaw < -0.3 && smile > 0.8));
    for (const { yaw, smile, wave, nod } of [samples[0], samples.at(-1)]) {
      assert.deepEqual([yaw, smile, wave, nod], [0, 0, 0, 0]);
    }
  }
  assert.ok(leader.every(({ nod, side }) => !nod && side === leader[0].side));
  assert.ok(peer.every(({ wave }) => !wave));
  assert.equal(leader.filter(({ wave }, i) => wave > 0 && !leader[i - 1].wave).length, 1);
  assert.equal(peer.filter(({ nod }, i) => nod > 0 && !peer[i - 1].nod).length, 1);
  const waveStart = leader.findIndex(({ wave }) => wave > 0.9);
  const response = peer.findIndex(({ nod }) => nod > 0.08);
  assert.ok(waveStart >= 0 && response > waveStart + 10 && leader[response].wave > 0.8);
});

test('Reducing the population ignores stale routes and restoring it replays the greeting', () => {
  const paths = crowd(4.4);
  const greeting = encounter(0, paths[0], paths, 96);
  assert.ok(greeting.wave > 0.9);
  const { yaw, smile, wave, nod } = encounter(0, paths[0], paths, 48);
  assert.deepEqual([yaw, smile, wave, nod], [0, 0, 0, 0]);
  assert.deepEqual(encounter(0, paths[0], paths, capacity), greeting);
});
