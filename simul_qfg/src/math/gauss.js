/**
 * As três quantidades fundamentais de Gauss e tudo o que delas decorre.
 *
 * ── Na superfície de referência ──────────────────────────────────────────────
 * Parametrizando o elipsoide por (φ, λ), o elemento linear é
 *
 *     ds² = E dφ² + 2F dφ dλ + G dλ²,   com  E = M²,  F = 0,  G = N² cos²φ
 *
 * F = 0 traduz o fato de meridianos e paralelos se cortarem em ângulo reto.
 *
 * ── No plano de projeção ────────────────────────────────────────────────────
 * Com x = x(φ,λ) e y = y(φ,λ):
 *
 *     E′ = x_φ² + y_φ²      F′ = x_φ x_λ + y_φ y_λ      G′ = x_λ² + y_λ²
 *
 * ── A ponte ─────────────────────────────────────────────────────────────────
 *     h  = √E′ / √E                    (escala ao longo do meridiano)
 *     k  = √G′ / √G                    (escala ao longo do paralelo)
 *     cos θ′ = F′ / √(E′G′)            (ângulo entre as imagens do meridiano
 *                                       e do paralelo)
 *     p  = h k sen θ′ = √(E′G′ − F′²) / √(EG − F²)      (escala areal)
 *
 * e a indicatriz de Tissot (Snyder 1987, eqs. 4-12 a 4-15):
 *     a′ = √(h² + k² + 2hk sen θ′)     b′ = √(h² + k² − 2hk sen θ′)
 *     a  = (a′ + b′)/2                 b  = (a′ − b′)/2
 *     sen(ω/2) = (a − b)/(a + b)
 *
 * Toda a classificação das projeções é uma condição sobre esses coeficientes:
 *   conforme     ⇔  F′ = 0  e  E′/E = G′/G   ⇔  h = k  ⇔  a = b  ⇔  ω = 0
 *   equivalente  ⇔  √(E′G′ − F′²) = √(EG − F²)  ⇔  p = 1  ⇔  a·b = 1
 *   equidistante ⇔  h = 1 (ou k = 1) numa direção-padrão
 */

import { grandeNormal, raioMeridiano, curvaturaGaussiana } from './ellipsoid.js';
import { jacobianoNumerico } from './deriv.js';

const HALF_PI = Math.PI / 2;

/**
 * Quantidades fundamentais de Gauss da SUPERFÍCIE no ponto φ.
 * Retorna E, F, G, o discriminante EG − F² e os raios de curvatura.
 */
export function qfgSuperficie(sup, phi) {
  const M = raioMeridiano(sup, phi);
  const N = grandeNormal(sup, phi);
  const cos = Math.cos(phi);
  const E = M * M;
  const F = 0;
  const G = N * N * cos * cos;
  return { M, N, E, F, G, disc: E * G - F * F, raizDisc: M * N * Math.abs(cos) };
}

/** Quantidades fundamentais de Gauss do PLANO, a partir do jacobiano. */
export function qfgPlano(jac) {
  const { xPhi, yPhi, xLam, yLam } = jac;
  const E = xPhi * xPhi + yPhi * yPhi;
  const F = xPhi * xLam + yPhi * yLam;
  const G = xLam * xLam + yLam * yLam;
  return { E, F, G, disc: E * G - F * F };
}

/**
 * Decomposição em valores singulares de uma matriz 2×2.
 * Os valores singulares de J (jacobiano no referencial local ortonormal) são
 * exatamente os semieixos a e b da indicatriz de Tissot, e os vetores
 * singulares dão as direções principais de deformação.
 */
export function svd2x2(a11, a12, a21, a22) {
  const e = (a11 + a22) / 2;
  const f = (a11 - a22) / 2;
  const g = (a21 + a12) / 2;
  const h = (a21 - a12) / 2;
  const q = Math.hypot(e, h);
  const r = Math.hypot(f, g);
  const s1 = q + r;
  const s2 = q - r;
  // Com J = U(φ) · diag(σ₁, σ₂) · V(θ)ᵀ tem-se atan2(h, e) = φ − θ e
  // atan2(g, f) = φ + θ, de onde saem os dois ângulos abaixo.
  const a1 = Math.atan2(g, f);
  const a2 = Math.atan2(h, e);
  return {
    sigma1: Math.abs(s1),
    sigma2: Math.abs(s2),
    // ângulo do vetor singular à esquerda: direção do semieixo maior da
    // indicatriz no plano, medida a partir do eixo x
    anguloPlano: (a1 + a2) / 2,
    // ângulo do vetor singular à direita: azimute, na superfície, da direção
    // de máxima deformação, medido do norte para leste
    anguloSuperficie: (a1 - a2) / 2,
    reflexao: s2 < 0,
  };
}

/**
 * Análise completa de um ponto: QFG da superfície e do plano, escalas,
 * indicatriz de Tissot e deformações.
 *
 * @param {object} proj  projeção instanciada (ver `projections.js`)
 * @param {number} phi   latitude em radianos
 * @param {number} lam   longitude em radianos
 */
export function analisarPonto(proj, phi, lam) {
  const sup = proj.superficie;
  const cos = Math.cos(phi);
  if (Math.abs(phi) >= HALF_PI - 1e-9 || Math.abs(cos) < 1e-12) {
    return { valido: false, motivo: 'polo', phi, lam };
  }
  if (!proj.dominio(phi, lam)) {
    return { valido: false, motivo: 'fora-do-dominio', phi, lam };
  }

  const sup_ = qfgSuperficie(sup, phi);
  const jac = jacobianoNumerico(proj.forward, phi, lam);
  const pl = qfgPlano(jac);

  if (!Number.isFinite(pl.E) || !Number.isFinite(pl.G) || pl.E <= 0 || pl.G <= 0) {
    return { valido: false, motivo: 'singular', phi, lam };
  }

  const h = Math.sqrt(pl.E / sup_.E);
  const k = Math.sqrt(pl.G / sup_.G);

  // θ′: ângulo entre as imagens do meridiano e do paralelo
  const raizProduto = Math.sqrt(pl.E * pl.G);
  const discPlano = Math.max(0, pl.disc);
  const senTheta = Math.min(1, Math.sqrt(discPlano) / raizProduto);
  const cosTheta = pl.F / raizProduto;
  const theta = Math.atan2(senTheta, cosTheta);

  // escala areal
  const p = Math.sqrt(discPlano) / sup_.raizDisc;

  // indicatriz de Tissot pelas fórmulas fechadas de Snyder
  const soma = Math.sqrt(Math.max(0, h * h + k * k + 2 * h * k * senTheta));
  const dif = Math.sqrt(Math.max(0, h * h + k * k - 2 * h * k * senTheta));
  const aSnyder = (soma + dif) / 2;
  const bSnyder = (soma - dif) / 2;

  // ... e pela SVD do jacobiano no referencial local (norte, leste),
  // que fornece também a ORIENTAÇÃO dos semieixos
  const j11 = jac.xPhi / sup_.M;
  const j12 = jac.xLam / (sup_.N * cos);
  const j21 = jac.yPhi / sup_.M;
  const j22 = jac.yLam / (sup_.N * cos);
  const svd = svd2x2(j11, j12, j21, j22);

  const a = svd.sigma1;
  const b = svd.sigma2;
  const omega = a + b > 0 ? 2 * Math.asin(Math.min(1, (a - b) / (a + b))) : 0;

  // ângulo, no plano, entre a imagem do meridiano e o eixo y (norte da grade),
  // positivo quando a imagem do meridiano se inclina para leste
  const convergencia = Math.atan2(jac.xPhi, jac.yPhi);

  return {
    valido: true,
    phi,
    lam,
    superficie: sup_,
    plano: pl,
    jacobiano: jac,
    jacobianoLocal: { j11, j12, j21, j22 },
    h,
    k,
    theta,
    senTheta,
    p,
    a,
    b,
    aSnyder,
    bSnyder,
    omega,
    convergencia,
    anguloEixoMaiorPlano: svd.anguloPlano,
    azimuteMaxDeformacao: svd.anguloSuperficie,
    curvaturaGaussiana: curvaturaGaussiana(sup, phi),
    // razão entre as formas fundamentais: JᵀJ = [[E′/E, F′/√(EG)], [·, G′/G]]
    formaComparada: {
      ee: pl.E / sup_.E,
      ff: pl.F / sup_.raizDisc,
      gg: pl.G / sup_.G,
    },
  };
}

/** Métricas disponíveis para colorir o mapa e traçar perfis. */
export const METRICAS = {
  h: {
    id: 'h',
    rotulo: 'h — escala no meridiano',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.h,
  },
  k: {
    id: 'k',
    rotulo: 'k — escala no paralelo',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.k,
  },
  p: {
    id: 'p',
    rotulo: 'p — escala areal',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.p,
  },
  omega: {
    id: 'omega',
    rotulo: 'ω — deformação angular máxima',
    unidade: '°',
    neutro: 0,
    divergente: false,
    extrair: (r) => (r.omega * 180) / Math.PI,
  },
  a: {
    id: 'a',
    rotulo: 'a — semieixo maior de Tissot',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.a,
  },
};

/**
 * Amostra uma métrica numa grade regular de (φ, λ), para o mapa de calor.
 * Retorna { valores: Float64Array, nPhi, nLam, min, max } com NaN fora do domínio.
 */
export function amostrarCampo(proj, metricaId, { passoGraus = 5, latMax = 89 } = {}) {
  const metrica = METRICAS[metricaId];
  const passo = (passoGraus * Math.PI) / 180;
  const limite = (latMax * Math.PI) / 180;
  // a amostragem em longitude é sempre relativa ao meridiano central: assim as
  // bordas da folha caem exatamente no corte do mapa, e não no meio dele
  const limLam = proj.limiteLambda;
  const nPhi = Math.floor((2 * limite) / passo) + 1;
  const nLam = Math.floor((2 * limLam) / passo) + 1;
  const valores = new Float64Array(nPhi * nLam).fill(NaN);
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < nPhi; i += 1) {
    const phi = -limite + i * passo;
    for (let j = 0; j < nLam; j += 1) {
      const lam = proj.lam0 - limLam + j * passo;
      const r = analisarPonto(proj, phi, lam);
      if (!r.valido) continue;
      const v = metrica.extrair(r);
      if (!Number.isFinite(v)) continue;
      valores[i * nLam + j] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  return { valores, nPhi, nLam, passo, limite, limLam, lam0: proj.lam0, min, max, metrica };
}

/** Perfil de uma métrica ao longo de um meridiano (λ fixo). */
export function perfilPorLatitude(proj, metricaId, lam, { passoGraus = 1, latMax = 88 } = {}) {
  // λ deve estar normalizado em torno do meridiano central (ver projections.js)
  const metrica = METRICAS[metricaId];
  const pontos = [];
  for (let g = -latMax; g <= latMax; g += passoGraus) {
    const phi = (g * Math.PI) / 180;
    const r = analisarPonto(proj, phi, lam);
    const v = r.valido ? metrica.extrair(r) : NaN;
    pontos.push({ grau: g, valor: Number.isFinite(v) ? v : NaN });
  }
  return { pontos, metrica };
}
