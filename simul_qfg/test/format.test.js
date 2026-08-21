import test from 'node:test';
import assert from 'node:assert/strict';
import { DEG } from '../src/math/ellipsoid.js';
import { cientifico, gms, ppm } from '../src/math/format.js';

test('gms não estoura o minuto ao arredondar os segundos', () => {
  assert.equal(gms(15 * DEG, true), '15° 00′ 00.00″ N');
  assert.equal(gms(-15 * DEG, true), '15° 00′ 00.00″ S');
  assert.equal(gms(-47.88 * DEG, false), '47° 52′ 48.00″ W');
  assert.equal(gms(0, true), '0° 00′ 00.00″ N');
  // um valor a um centésimo de segundo de estourar grau, minuto e segundo
  assert.equal(gms((45 - 1 / 3600 / 1000) * DEG, true), '45° 00′ 00.00″ N');
});

test('ppm e notação científica', () => {
  assert.equal(ppm(0.9996), '-400,0 ppm');
  assert.equal(ppm(1), '0,0 ppm');
  assert.equal(cientifico(0), '0');
  assert.match(cientifico(4.02e13), /10\^13/);
});
