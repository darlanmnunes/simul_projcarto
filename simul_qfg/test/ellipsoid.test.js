import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEG,
  SUPERFICIES,
  arcoMeridiano,
  criarSuperficie,
  curvaturaGaussiana,
  grandeNormal,
  latitudeIsometrica,
  funcaoAutalica,
  raioMeridiano,
} from '../src/math/ellipsoid.js';

const perto = (a, b, tol, msg) =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} ≠ ${b} (tol ${tol})`);

test('identidades exatas dos raios de curvatura', () => {
  for (const id of Object.keys(SUPERFICIES)) {
    const s = criarSuperficie(id);
    perto(grandeNormal(s, 0), s.a, 1e-9, `N(0) = a em ${id}`);
    perto(raioMeridiano(s, 0), s.a * (1 - s.eps2), 1e-9, `M(0) = a(1−ε²) em ${id}`);
    const c = s.a / Math.sqrt(1 - s.eps2);
    perto(raioMeridiano(s, Math.PI / 2), c, 1e-6, `M(90°) = c em ${id}`);
    perto(grandeNormal(s, Math.PI / 2), c, 1e-6, `N(90°) = c em ${id}`);
    // fora dos polos e do equador, M < N sempre
    for (const g of [10, 30, 45, 60, 80]) {
      assert.ok(raioMeridiano(s, g * DEG) <= grandeNormal(s, g * DEG) + 1e-9, 'M ≤ N');
    }
  }
});

test('esfera: M = N = R e curvatura constante', () => {
  const s = criarSuperficie('ESFERA');
  for (const g of [-80, -30, 0, 25, 70]) {
    perto(raioMeridiano(s, g * DEG), s.a, 1e-9, 'M = R');
    perto(grandeNormal(s, g * DEG), s.a, 1e-9, 'N = R');
    perto(curvaturaGaussiana(s, g * DEG), 1 / (s.a * s.a), 1e-20, 'K = 1/R²');
  }
});

test('arco de meridiano: quadrante do GRS80', () => {
  const s = criarSuperficie('GRS80');
  perto(arcoMeridiano(s, Math.PI / 2), 10001965.729, 1e-3, 'quadrante meridiano');
  perto(arcoMeridiano(s, 0), 0, 1e-9, 'arco no equador');
  perto(arcoMeridiano(s, -Math.PI / 4), -arcoMeridiano(s, Math.PI / 4), 1e-9, 'simetria');
});

test('arco de meridiano concorda com a integral de M dφ', () => {
  const s = criarSuperficie('GRS80');
  // Simpson com passo fino sobre a definição s(φ) = ∫ M(φ) dφ
  const alvo = 60 * DEG;
  const n = 20000;
  const h = alvo / n;
  let soma = raioMeridiano(s, 0) + raioMeridiano(s, alvo);
  for (let i = 1; i < n; i += 1) {
    soma += (i % 2 === 0 ? 2 : 4) * raioMeridiano(s, i * h);
  }
  perto(((h / 3) * soma), arcoMeridiano(s, alvo), 1e-3, 'série vs integração numérica');
});

test('latitude isométrica q e função autálica Q degeneram no caso esférico', () => {
  const s = criarSuperficie('ESFERA');
  for (const g of [-60, -15, 0, 40, 75]) {
    const phi = g * DEG;
    perto(
      latitudeIsometrica(s, phi),
      Math.log(Math.tan(Math.PI / 4 + phi / 2)),
      1e-12,
      'q esférico',
    );
    perto(funcaoAutalica(s, phi), 2 * Math.sin(phi), 1e-12, 'Q → 2 sen φ');
  }
});

test('função autálica Q do elipsoide é próxima da esférica e define o raio autálico', () => {
  const s = criarSuperficie('GRS80');
  // R_A = a√(Q_p/2) deve reproduzir o raio autálico tabelado do GRS80
  const RA = s.a * Math.sqrt(funcaoAutalica(s, Math.PI / 2) / 2);
  perto(RA, 6371007.181, 1e-3, 'raio autálico do GRS80');
  for (const g of [10, 45, 80]) {
    const phi = g * DEG;
    perto(funcaoAutalica(s, phi), 2 * Math.sin(phi), 1e-2, 'Q ≈ 2 sen φ no GRS80');
  }
});
