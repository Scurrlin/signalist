import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPricePoints, sampleCurve } from '../lib/price-curve.ts';

const quote = { t: Date.UTC(2026, 10, 15) / 1000, c: 120, pc: 100 };

test('return milestones are ordered oldest to newest and include the latest price', () => {
  const points = getPricePoints(quote, {
    '52WeekPriceReturnDaily': 25,
    '26WeekPriceReturnDaily': -20,
    '13WeekPriceReturnDaily': 0,
    '5DayPriceReturnDaily': null,
  });
  assert.deepEqual(points.map(point => point.price), [80, 125, 100, 120]);
  const line = sampleCurve(points);
  assert.equal(line[0], 0);
  assert.ok(Math.abs(line.at(-1) - (120 - 80) / (125 - 80)) < 0.0001);
  assert.ok(line.every(point => point >= 0 && point <= 1));
});

test('do not chart sparse, flat, or inconsistent prices', () => {
  const returns = { '52WeekPriceReturnDaily': 15, '26WeekPriceReturnDaily': -5 };
  assert.equal(sampleCurve(getPricePoints(quote, { '5DayPriceReturnDaily': 5 })), null);
  assert.equal(sampleCurve(getPricePoints(quote, { ...returns, '52WeekHigh': 12 })), null);
  assert.equal(sampleCurve(getPricePoints({ ...quote, c: 100 }, {
    '52WeekPriceReturnDaily': 0, '26WeekPriceReturnDaily': 0,
  })), null);
});
