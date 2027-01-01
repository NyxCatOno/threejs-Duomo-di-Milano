import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FramePacing } from '../src/framePacing.ts';

test('Reports an unclamped long frame until it leaves the last 60 intervals', () => {
  const pacing = new FramePacing();
  pacing.sample(0);
  pacing.sample(150);
  for (let i = 1; i <= 59; i += 1) pacing.sample(150 + i * 16);
  assert.deepEqual(pacing.read(), { frames: 60, worst: 150, late: 1 });
  pacing.sample(1110);
  assert.deepEqual(pacing.read(), { frames: 60, worst: 16, late: 0 });
});

test('A new walk does not count the preceding static interval', () => {
  const pacing = new FramePacing();
  pacing.sample(0);
  pacing.sample(33);
  pacing.reset();
  pacing.sample(50000);
  pacing.sample(50017);
  pacing.sample(50033);
  assert.deepEqual(pacing.read(), { frames: 2, worst: 17, late: 1 });
});
