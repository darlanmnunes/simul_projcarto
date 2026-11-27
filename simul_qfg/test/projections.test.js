import test from 'node:test';
import assert from 'node:assert/strict';
import { DEG, criarSuperficie } from '../src/math/ellipsoid.js';
import {
  PROJECOES,
  criarProjecao,
  deltaLongitude,
  parametrosPadrao,
} from '../src/math/projections.js';
import { analisarPonto } from '../src/math/gauss.js';
import { avaliarPropriedades, classificarGlobal } from '../src/math/properties.js';

const GRS80 = criarSuperficie('GRS80');
const ESFERA = criarSuperficie('ESFERA');

test('normalização da diferença de longitude', () => {
  assert.ok(Math.abs(deltaLongitude(170 * DEG, -170 * DEG) - -20 * DEG) < 1e-12);
  assert.ok(Math.abs(deltaLongitude(-170 * DEG, 170 * DEG) - 20 * DEG) < 1e-12);
  assert.ok(Math.abs(deltaLongitude(0, 0)) < 1e-12);
  for (let g = -360; g <= 360; g += 7) {
    const d = deltaLongitude(g * DEG, 30 * DEG);
    assert.ok(d > -Math.PI - 1e-12 && d <= Math.PI + 1e-12, `intervalo em ${g}`);
  }
});

test('toda projeção produz coordenadas finitas em seu domínio', () => {
  for (const def of PROJECOES) {
    for (const sup of [ESFERA, GRS80]) {
      const proj = criarProjecao(def.id, sup, {});
      let avaliados = 0;
      for (let g = -85; g <= 85; g += 5) {
        for (let l = -180; l <= 180; l += 10) {
          const phi = g * DEG;
          const lam = l * DEG;
          if (!proj.dominio(phi, lam)) continue;
          const { x, y } = proj.forward(phi, lam);
          assert.ok(Number.isFinite(x) && Number.isFinite(y), `${def.id} em ${g},${l}`);
          avaliados += 1;
        }
      }
      assert.ok(avaliados > 50, `${def.id}: domínio útil`);
    }
  }
});

test('a propriedade declarada de cada projeção é confirmada numericamente', () => {
  for (const def of PROJECOES) {
    const sup = def.exataNoElipsoide ? GRS80 : ESFERA;
    const proj = criarProjecao(def.id, sup, {});
    const c = classificarGlobal(proj, { passoGraus: 15, latMax: 60 });
    assert.ok(c.amostras > 50, `${def.id}: amostras suficientes`);
    if (def.propriedade === 'conforme') {
      assert.ok(c.conforme.atende, `${def.id} deve ser conforme (resíduo ${c.conforme.residuo})`);
      assert.ok(!c.equivalente.atende, `${def.id} não pode ser também equivalente`);
    }
    if (def.propriedade === 'equivalente') {
      assert.ok(
        c.equivalente.atende,
        `${def.id} deve ser equivalente (resíduo ${c.equivalente.residuo})`,
      );
      assert.ok(!c.conforme.atende, `${def.id} não pode ser também conforme`);
    }
    if (def.propriedade === 'equidistante') {
      assert.ok(
        c.equidistante.atende,
        `${def.id} deve ter direção em verdadeira grandeza (resíduo ${c.equidistante.residuo})`,
      );
    }
    if (def.propriedade === 'afilática') {
      assert.ok(!c.conforme.atende && !c.equivalente.atende, `${def.id} é afilática`);
    }
  }
});

test('nenhuma projeção é conforme e equivalente ao mesmo tempo (Theorema Egregium)', () => {
  for (const def of PROJECOES) {
    const proj = criarProjecao(def.id, GRS80, {});
    const c = classificarGlobal(proj, { passoGraus: 20, latMax: 60 });
    assert.ok(
      !(c.conforme.atende && c.equivalente.atende),
      `${def.id}: conformidade e equivalência simultâneas seriam uma isometria`,
    );
  }
});

test('parâmetros padrão cobrem todos os controles declarados', () => {
  for (const def of PROJECOES) {
    const p = parametrosPadrao(def.id);
    for (const par of def.params) {
      assert.equal(typeof p[par.id], 'number', `${def.id}: ${par.id} numérico`);
      assert.ok(p[par.id] >= par.min && p[par.id] <= par.max, `${def.id}: ${par.id} no intervalo`);
    }
  }
});

test('paralelos padrão da Cônica Conforme de Lambert têm escala unitária', () => {
  const proj = criarProjecao('conica_conforme_lambert', GRS80, {
    lon0: -54, lat0: -15, lat1: -5, lat2: -35,
  });
  for (const g of [-5, -35]) {
    const r = analisarPonto(proj, g * DEG, -54 * DEG);
    assert.ok(Math.abs(r.mPhi - 1) < 1e-9, `m_φ = 1 no paralelo padrão ${g}°`);
    assert.ok(Math.abs(r.mLambda - 1) < 1e-9, `m_λ = 1 no paralelo padrão ${g}°`);
  }
  // entre os paralelos padrão a escala é menor que 1 (secância)
  const dentro = analisarPonto(proj, -20 * DEG, -54 * DEG);
  assert.ok(dentro.mLambda < 1, 'escala < 1 entre os paralelos padrão');
  // fora deles, maior que 1
  const fora = analisarPonto(proj, 5 * DEG, -54 * DEG);
  assert.ok(fora.mLambda > 1, 'escala > 1 fora dos paralelos padrão');
});

test('paralelos padrão da Albers e da Cilíndrica Equivalente têm escala unitária', () => {
  const albers = criarProjecao('conica_equivalente_albers', GRS80, {
    lon0: -54, lat0: -15, lat1: -5, lat2: -35,
  });
  for (const g of [-5, -35]) {
    const r = analisarPonto(albers, g * DEG, -54 * DEG);
    assert.ok(Math.abs(r.mPhi - 1) < 1e-8 && Math.abs(r.mLambda - 1) < 1e-8, `Albers em ${g}°`);
  }
  const cil = criarProjecao('cilindrica_equivalente', GRS80, { lon0: 0, lat1: 30 });
  const r = analisarPonto(cil, 30 * DEG, 10 * DEG);
  assert.ok(Math.abs(r.mPhi - 1) < 1e-8 && Math.abs(r.mLambda - 1) < 1e-8, 'paralelo padrão 30°');
});

test('avaliarPropriedades descreve corretamente um ponto isolado', () => {
  const proj = criarProjecao('mercator', ESFERA, {});
  const av = avaliarPropriedades(analisarPonto(proj, 45 * DEG, 10 * DEG));
  assert.ok(av.conforme.atende);
  assert.ok(!av.equivalente.atende);
  assert.equal(avaliarPropriedades({ valido: false }), null);
});

test('pontos fora do domínio e nos polos são recusados', () => {
  const tm = criarProjecao('transversa_mercator', GRS80, { lon0: 0, lat0: 0, k0: 0.9996 });
  assert.equal(analisarPonto(tm, 10 * DEG, 60 * DEG).valido, false);
  assert.equal(analisarPonto(tm, 90 * DEG, 0).valido, false);
  const orto = criarProjecao('ortografica', ESFERA, { lon0: 0, lat0: 0 });
  assert.equal(analisarPonto(orto, 0, 120 * DEG).valido, false);
  assert.equal(analisarPonto(orto, 0, 30 * DEG).valido, true);
});

test('a escala da Transversa de Mercator cresce como k₀(1 + d²/2R²)', () => {
  const proj = criarProjecao('transversa_mercator', ESFERA, { lon0: 0, lat0: 0, k0: 1 });
  const R = ESFERA.a;
  for (const g of [0, 20, 40]) {
    for (const dl of [1, 2, 3]) {
      const r = analisarPonto(proj, g * DEG, dl * DEG);
      const d = r.plano ? proj.forward(g * DEG, dl * DEG).x : 0;
      const aprox = 1 + (d * d) / (2 * R * R);
      assert.ok(
        Math.abs(r.mLambda - aprox) < 2e-5,
        `m_λ ≈ 1 + d²/2R² em ${g}°/${dl}°: ${r.mLambda} vs ${aprox}`,
      );
    }
  }
});
