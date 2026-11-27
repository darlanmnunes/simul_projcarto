/**
 * As três quantidades fundamentais de Gauss (QFG) e tudo o que delas decorre.
 *
 * Notação da disciplina EAM 431: minúsculas (e, f, g) na superfície de
 * referência (SR), maiúsculas (E, F, G) na superfície de projeção (SP).
 *
 * ── Na superfície de referência ──────────────────────────────────────────────
 * Parametrizando o elipsoide por (φ, λ), o elemento linear é
 *
 *     ds² = e dφ² + 2f dφ dλ + g dλ²,   com  e = M²,  f = 0,  g = N² cos²φ
 *
 * f = 0 traduz o fato de meridianos e paralelos se cortarem em ângulo reto.
 *
 * ── No plano de projeção ────────────────────────────────────────────────────
 * Com x = x(φ,λ) e y = y(φ,λ):
 *
 *     E = x_φ² + y_φ²      F = x_φ x_λ + y_φ y_λ      G = x_λ² + y_λ²
 *
 * ── A ponte ─────────────────────────────────────────────────────────────────
 *     m_φ = √E / √e                  (fator de escala ao longo do meridiano)
 *     m_λ = √G / √g                  (fator de escala ao longo do paralelo)
 *     cos θ′ = F / √(EG)             (ângulo entre as imagens do meridiano
 *                                     e do paralelo)
 *     σ = m_φ m_λ sen θ′ = √(EG − F²) / √(eg − f²)      (fator de área)
 *
 * e a indicatriz de Tissot (Snyder 1987, eqs. 4-12 a 4-15, na notação da
 * disciplina):
 *     a + b = √(m_φ² + m_λ² + 2 m_φ m_λ sen θ′)
 *     a − b = √(m_φ² + m_λ² − 2 m_φ m_λ sen θ′)
 *     sen(ϖ/2) = (a − b)/(a + b)     (deformação angular máxima)
 *
 * Toda a classificação das projeções é uma condição sobre esses coeficientes:
 *   conforme     ⇔  F = 0  e  E/e = G/g   ⇔  m_φ = m_λ  ⇔  a = b  ⇔  ϖ = 0
 *   equivalente  ⇔  √(EG − F²) = √(eg − f²)  ⇔  σ = 1  ⇔  a·b = 1
 *   equidistante ⇔  m_φ = 1 (ou m_λ = 1) numa direção-padrão
 *
 * Nos nomes do código: mPhi = m_φ, mLambda = m_λ, sigma = σ, varpi = ϖ.
 */

import { grandeNormal, raioMeridiano, curvaturaGaussiana } from './ellipsoid.js';
import { jacobianoNumerico } from './deriv.js';

const HALF_PI = Math.PI / 2;

/**
 * Quantidades fundamentais de Gauss da SUPERFÍCIE no ponto φ.
 * Retorna e, f, g, o discriminante eg − f² e os raios de curvatura.
 */
export function qfgSuperficie(sup, phi) {
  const M = raioMeridiano(sup, phi);
  const N = grandeNormal(sup, phi);
  const cos = Math.cos(phi);
  const e = M * M;
  const f = 0;
  const g = N * N * cos * cos;
  return { M, N, e, f, g, disc: e * g - f * f, raizDisc: M * N * Math.abs(cos) };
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
  // somas e diferenças auxiliares (nada a ver com as QFG e, f, g)
  const sDiag = (a11 + a22) / 2;
  const dDiag = (a11 - a22) / 2;
  const sCruz = (a21 + a12) / 2;
  const dCruz = (a21 - a12) / 2;
  const q = Math.hypot(sDiag, dCruz);
  const r = Math.hypot(dDiag, sCruz);
  const s1 = q + r;
  const s2 = q - r;
  // Com J = U(α) · diag(s₁, s₂) · V(β)ᵀ tem-se atan2(dCruz, sDiag) = α − β e
  // atan2(sCruz, dDiag) = α + β, de onde saem os dois ângulos abaixo.
  const a1 = Math.atan2(sCruz, dDiag);
  const a2 = Math.atan2(dCruz, sDiag);
  return {
    // valores singulares: semieixos maior (a) e menor (b) da indicatriz
    valorMaior: Math.abs(s1),
    valorMenor: Math.abs(s2),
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

  const mPhi = Math.sqrt(pl.E / sup_.e);
  const mLambda = Math.sqrt(pl.G / sup_.g);

  // θ′: ângulo entre as imagens do meridiano e do paralelo
  const raizProduto = Math.sqrt(pl.E * pl.G);
  const discPlano = Math.max(0, pl.disc);
  const senTheta = Math.min(1, Math.sqrt(discPlano) / raizProduto);
  const cosTheta = pl.F / raizProduto;
  const theta = Math.atan2(senTheta, cosTheta);

  // fator de área σ
  const sigma = Math.sqrt(discPlano) / sup_.raizDisc;

  // indicatriz de Tissot pelas fórmulas fechadas de Snyder: soma = a + b, dif = a − b
  const quadrados = mPhi * mPhi + mLambda * mLambda;
  const soma = Math.sqrt(Math.max(0, quadrados + 2 * mPhi * mLambda * senTheta));
  const dif = Math.sqrt(Math.max(0, quadrados - 2 * mPhi * mLambda * senTheta));
  const aSnyder = (soma + dif) / 2;
  const bSnyder = (soma - dif) / 2;

  // ... e pela SVD do jacobiano no referencial local (norte, leste),
  // que fornece também a ORIENTAÇÃO dos semieixos
  const j11 = jac.xPhi / sup_.M;
  const j12 = jac.xLam / (sup_.N * cos);
  const j21 = jac.yPhi / sup_.M;
  const j22 = jac.yLam / (sup_.N * cos);
  const svd = svd2x2(j11, j12, j21, j22);

  const a = svd.valorMaior;
  const b = svd.valorMenor;
  // deformação angular máxima ϖ
  const varpi = a + b > 0 ? 2 * Math.asin(Math.min(1, (a - b) / (a + b))) : 0;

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
    mPhi,
    mLambda,
    theta,
    senTheta,
    sigma,
    a,
    b,
    aSnyder,
    bSnyder,
    varpi,
    convergencia,
    anguloEixoMaiorPlano: svd.anguloPlano,
    azimuteMaxDeformacao: svd.anguloSuperficie,
    curvaturaGaussiana: curvaturaGaussiana(sup, phi),
    // razão entre as formas fundamentais da SP e da SR: JᵀJ = [[E/e, F/√(eg)], [·, G/g]]
    formaComparada: {
      ee: pl.E / sup_.e,
      ff: pl.F / sup_.raizDisc,
      gg: pl.G / sup_.g,
    },
  };
}

/**
 * Métricas disponíveis para colorir o mapa e traçar perfis.
 *
 * `simbolo` usa "_" para o índice (m_φ): a interface o converte em subscrito
 * (ver `ui/simbolos.js`); onde não há como formatar, como nas opções de um
 * <select>, ele aparece assim mesmo, como no CSV de notação da disciplina.
 */
export const METRICAS = {
  mPhi: {
    id: 'mPhi',
    simbolo: 'm_φ',
    nome: 'fator de escala no meridiano',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.mPhi,
  },
  mLambda: {
    id: 'mLambda',
    simbolo: 'm_λ',
    nome: 'fator de escala no paralelo',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.mLambda,
  },
  sigma: {
    id: 'sigma',
    simbolo: 'σ',
    nome: 'fator de área',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.sigma,
  },
  varpi: {
    id: 'varpi',
    simbolo: 'ϖ',
    nome: 'deformação angular máxima',
    unidade: '°',
    neutro: 0,
    divergente: false,
    extrair: (r) => (r.varpi * 180) / Math.PI,
  },
  a: {
    id: 'a',
    simbolo: 'a',
    nome: 'semieixo maior de Tissot',
    unidade: '',
    neutro: 1,
    divergente: true,
    extrair: (r) => r.a,
  },
};
for (const m of Object.values(METRICAS)) m.rotulo = `${m.simbolo} - ${m.nome}`;

/**
 * Identificadores antigos das métricas (notação de Snyder e do PROJ), aceitos
 * nos links distribuídos antes da troca para a notação da disciplina.
 */
export const METRICAS_ANTIGAS = { h: 'mPhi', k: 'mLambda', p: 'sigma', omega: 'varpi' };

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
