import test from 'node:test';
import assert from 'node:assert/strict';
import { DEG, RAD, criarSuperficie, grandeNormal, raioMeridiano } from '../src/math/ellipsoid.js';
import { criarProjecao } from '../src/math/projections.js';
import { analisarPonto, qfgSuperficie, svd2x2 } from '../src/math/gauss.js';
import { jacobianoNumerico } from '../src/math/deriv.js';

const ESFERA = criarSuperficie('ESFERA');
const GRS80 = criarSuperficie('GRS80');
const AMOSTRA = [
  [-60, -150], [-35, -45], [-10, 20], [0, 0], [15, 90], [40, -70], [62, 130],
];

const relativo = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));
const pertoRel = (a, b, tol, msg) =>
  assert.ok(relativo(a, b) <= tol, `${msg}: ${a} ≠ ${b} (relativo ${relativo(a, b)})`);

/* ------------------------------------------------ QFG da superfície */

test('E = M², F = 0, G = N²cos²φ e o discriminante EG − F² = (MN cos φ)²', () => {
  for (const [g] of AMOSTRA) {
    const phi = g * DEG;
    const q = qfgSuperficie(GRS80, phi);
    pertoRel(q.E, raioMeridiano(GRS80, phi) ** 2, 1e-15, 'E = M²');
    assert.equal(q.F, 0);
    pertoRel(q.G, (grandeNormal(GRS80, phi) * Math.cos(phi)) ** 2, 1e-15, 'G = N²cos²φ');
    pertoRel(Math.sqrt(q.disc), q.raizDisc, 1e-12, '√(EG − F²) = MN cos φ');
  }
});

/* ------------------------------------- valores analíticos conhecidos */

test('Mercator esférica: h = k = sec φ, F′ = 0, ω = 0 e p = sec²φ', () => {
  const proj = criarProjecao('mercator', ESFERA, { lon0: 0, lat1: 0 });
  for (const [g, l] of AMOSTRA) {
    const r = analisarPonto(proj, g * DEG, l * DEG);
    const sec = 1 / Math.cos(g * DEG);
    pertoRel(r.h, sec, 1e-9, `h em ${g}°`);
    pertoRel(r.k, sec, 1e-9, `k em ${g}°`);
    pertoRel(r.p, sec * sec, 1e-9, `p em ${g}°`);
    assert.ok(Math.abs(r.plano.F) / Math.sqrt(r.plano.E * r.plano.G) < 1e-10, 'F′ = 0');
    assert.ok(r.omega * RAD < 1e-6, 'ω = 0');
    pertoRel(r.a, r.b, 1e-8, 'indicatriz circular');
  }
});

test('Plate Carrée esférica: h = 1 e k = sec φ', () => {
  const proj = criarProjecao('equidistante_cilindrica', ESFERA, { lon0: 0, lat1: 0 });
  for (const [g, l] of AMOSTRA) {
    const r = analisarPonto(proj, g * DEG, l * DEG);
    pertoRel(r.h, 1, 1e-9, 'h = 1');
    pertoRel(r.k, 1 / Math.cos(g * DEG), 1e-9, 'k = sec φ');
    pertoRel(r.theta, Math.PI / 2, 1e-9, 'θ′ = 90°');
  }
});

test('Plate Carrée elipsoidal: h = 1 (y é o próprio arco de meridiano)', () => {
  const proj = criarProjecao('equidistante_cilindrica', GRS80, { lon0: 0, lat1: 0 });
  for (const [g, l] of AMOSTRA) {
    pertoRel(analisarPonto(proj, g * DEG, l * DEG).h, 1, 1e-9, `h = 1 em ${g}°`);
  }
});

test('Transversa de Mercator: k = k₀ sobre o meridiano central', () => {
  for (const sup of [ESFERA, GRS80]) {
    const proj = criarProjecao('transversa_mercator', sup, { lon0: -45, lat0: 0, k0: 0.9996 });
    for (const g of [-30, -10, 0, 20, 55]) {
      const r = analisarPonto(proj, g * DEG, -45 * DEG);
      pertoRel(r.h, 0.9996, 1e-8, `h no MC em ${g}°`);
      pertoRel(r.k, 0.9996, 1e-8, `k no MC em ${g}°`);
      pertoRel(r.p, 0.9996 ** 2, 1e-8, `p no MC em ${g}°`);
    }
    // fator de escala cresce com o afastamento do meridiano central
    const perto0 = analisarPonto(proj, 20 * DEG, -44 * DEG);
    const longe = analisarPonto(proj, 20 * DEG, -42 * DEG);
    assert.ok(longe.k > perto0.k, 'k cresce afastando-se do MC');
  }
});

test('projeções conformes: h = k, F′ = 0 e ω ≈ 0 em todo o domínio', () => {
  const casos = [
    ['mercator', {}],
    ['transversa_mercator', { lon0: 0, lat0: 0, k0: 0.9996 }],
    ['conica_conforme_lambert', { lon0: 0, lat0: 0, lat1: -10, lat2: -35 }],
    ['estereografica', { lon0: 0, lat0: 40, k0: 1 }],
  ];
  for (const [id, params] of casos) {
    for (const sup of [ESFERA, GRS80]) {
      const proj = criarProjecao(id, sup, params);
      for (const [g, l] of AMOSTRA) {
        const r = analisarPonto(proj, g * DEG, l * DEG);
        if (!r.valido) continue;
        pertoRel(r.h, r.k, 1e-7, `${id} h = k em ${g},${l}`);
        assert.ok(
          Math.abs(r.plano.F) / Math.sqrt(r.plano.E * r.plano.G) < 1e-7,
          `${id}: F′ = 0 em ${g},${l}`,
        );
        assert.ok(r.omega * RAD < 1e-4, `${id}: ω ≈ 0 em ${g},${l}`);
        pertoRel(r.formaComparada.ee, r.formaComparada.gg, 1e-7, `${id}: E′/E = G′/G`);
      }
    }
  }
});

test('projeções equivalentes: p = 1 e a·b = 1 em todo o domínio', () => {
  const casos = [
    ['cilindrica_equivalente', { lon0: 0, lat1: 30 }],
    ['conica_equivalente_albers', { lon0: 0, lat0: -15, lat1: -5, lat2: -40 }],
    ['azimutal_equivalente', { lon0: 0, lat0: 20 }],
    ['sinusoidal', { lon0: 0 }],
    ['mollweide', { lon0: 0 }],
  ];
  for (const [id, params] of casos) {
    for (const sup of [ESFERA, GRS80]) {
      const proj = criarProjecao(id, sup, params);
      for (const [g, l] of AMOSTRA) {
        const r = analisarPonto(proj, g * DEG, l * DEG);
        if (!r.valido) continue;
        pertoRel(r.p, 1, 1e-7, `${id}: p = 1 em ${g},${l} (${sup.id})`);
        pertoRel(r.a * r.b, 1, 1e-7, `${id}: a·b = 1 em ${g},${l}`);
      }
    }
  }
});

test('Cônica Equidistante: h = 1; Azimutal Equidistante: escala radial unitária', () => {
  const conica = criarProjecao('conica_equidistante', GRS80, {
    lon0: 0, lat0: -15, lat1: -5, lat2: -40,
  });
  for (const [g, l] of AMOSTRA) {
    const r = analisarPonto(conica, g * DEG, l * DEG);
    if (r.valido) pertoRel(r.h, 1, 1e-8, 'cônica equidistante h = 1');
  }
  // Na azimutal equidistante a direção preservada é a radial: b ≤ 1 ≤ a.
  const azim = criarProjecao('azimutal_equidistante', ESFERA, { lon0: 0, lat0: 0 });
  for (const [g, l] of AMOSTRA) {
    const r = analisarPonto(azim, g * DEG, l * DEG);
    if (!r.valido) continue;
    assert.ok(r.b <= 1 + 1e-7 && r.a >= 1 - 1e-7, `escala unitária radial em ${g},${l}`);
  }
});

test('Azimutal Equidistante esférica: distância ao centro em verdadeira grandeza', () => {
  const proj = criarProjecao('azimutal_equidistante', ESFERA, { lon0: 0, lat0: 0 });
  for (const [g, l] of AMOSTRA) {
    const p = proj.forward(g * DEG, l * DEG);
    const cosc = Math.cos(g * DEG) * Math.cos(l * DEG);
    const esperado = ESFERA.a * Math.acos(Math.max(-1, Math.min(1, cosc)));
    pertoRel(Math.hypot(p.x, p.y), esperado, 1e-9, `distância radial em ${g},${l}`);
  }
});

/* ------------------------------------------------ coerência interna */

test('identidades internas: p = h k sen θ′ e a, b da SVD batem com Snyder', () => {
  const ids = [
    'equidistante_cilindrica', 'mercator', 'cilindrica_equivalente', 'transversa_mercator',
    'conica_conforme_lambert', 'conica_equivalente_albers', 'conica_equidistante',
    'estereografica', 'azimutal_equivalente', 'azimutal_equidistante', 'ortografica',
    'sinusoidal', 'mollweide',
  ];
  for (const id of ids) {
    const proj = criarProjecao(id, GRS80, {});
    for (const [g, l] of AMOSTRA) {
      const r = analisarPonto(proj, g * DEG, l * DEG);
      if (!r.valido) continue;
      pertoRel(r.p, r.h * r.k * r.senTheta, 1e-9, `${id}: p = h k sen θ′`);
      pertoRel(r.a, r.aSnyder, 1e-7, `${id}: a (SVD) = a (Snyder)`);
      pertoRel(r.b, r.bSnyder, 1e-6, `${id}: b (SVD) = b (Snyder)`);
      pertoRel(r.a * r.b, r.p, 1e-8, `${id}: a·b = p`);
      pertoRel(r.a * r.a + r.b * r.b, r.h * r.h + r.k * r.k, 1e-8, `${id}: a² + b² = h² + k²`);
      const omegaSnyder = 2 * Math.asin((r.aSnyder - r.bSnyder) / (r.aSnyder + r.bSnyder));
      // em projeções conformes a − b sofre cancelamento: comparação absoluta
      assert.ok(Math.abs(r.omega - omegaSnyder) < 1e-6, `${id}: ω coerente`);
    }
  }
});

test('SVD 2×2 reconstrói a matriz original', () => {
  const casos = [[1, 0, 0, 1], [2, 0.5, -0.3, 1.7], [0.4, -1.2, 0.9, 0.1], [1, 1, 0, 1]];
  for (const [a11, a12, a21, a22] of casos) {
    const s = svd2x2(a11, a12, a21, a22);
    const cu = Math.cos(s.anguloPlano);
    const su = Math.sin(s.anguloPlano);
    const cv = Math.cos(s.anguloSuperficie);
    const sv = Math.sin(s.anguloSuperficie);
    const s2 = s.reflexao ? -s.sigma2 : s.sigma2;
    // U · Σ · Vᵀ
    const r11 = cu * s.sigma1 * cv + -su * s2 * -sv;
    const r12 = cu * s.sigma1 * sv + -su * s2 * cv;
    const r21 = su * s.sigma1 * cv + cu * s2 * -sv;
    const r22 = su * s.sigma1 * sv + cu * s2 * cv;
    assert.ok(Math.abs(r11 - a11) < 1e-12 && Math.abs(r12 - a12) < 1e-12, 'linha 1');
    assert.ok(Math.abs(r21 - a21) < 1e-12 && Math.abs(r22 - a22) < 1e-12, 'linha 2');
    assert.ok(s.sigma1 >= s.sigma2, 'σ₁ ≥ σ₂');
  }
});

test('derivadas numéricas concordam com as analíticas', () => {
  const R = ESFERA.a;
  // Mercator esférica: x = R λ, y = R ln tan(π/4 + φ/2)
  const merc = (phi, lam) => ({
    x: R * lam,
    y: R * Math.log(Math.tan(Math.PI / 4 + phi / 2)),
  });
  for (const [g, l] of AMOSTRA) {
    const phi = g * DEG;
    const j = jacobianoNumerico(merc, phi, l * DEG);
    pertoRel(j.xLam, R, 1e-10, '∂x/∂λ');
    assert.ok(Math.abs(j.xPhi) < 1e-3, '∂x/∂φ = 0');
    pertoRel(j.yPhi, R / Math.cos(phi), 1e-10, '∂y/∂φ = R sec φ');
    assert.ok(Math.abs(j.yLam) < 1e-3, '∂y/∂λ = 0');
  }
});

test('escalas são invariantes à rotação do sistema plano', () => {
  // h, k, θ′, p e ω dependem apenas da métrica: girar o plano não os altera.
  const proj = criarProjecao('conica_equivalente_albers', GRS80, {});
  const ang = 0.7;
  const girada = {
    ...proj,
    forward(phi, lam) {
      const { x, y } = proj.forward(phi, lam);
      return { x: x * Math.cos(ang) - y * Math.sin(ang), y: x * Math.sin(ang) + y * Math.cos(ang) };
    },
  };
  for (const [g, l] of AMOSTRA) {
    const a = analisarPonto(proj, g * DEG, l * DEG);
    const b = analisarPonto(girada, g * DEG, l * DEG);
    if (!a.valido || !b.valido) continue;
    pertoRel(b.h, a.h, 1e-9, 'h invariante');
    pertoRel(b.k, a.k, 1e-9, 'k invariante');
    pertoRel(b.p, a.p, 1e-9, 'p invariante');
    pertoRel(b.theta, a.theta, 1e-9, 'θ′ invariante');
  }
});
