/**
 * Verificação das propriedades especiais a partir das QFG.
 *
 * As três propriedades clássicas não são definições geométricas vagas: são
 * condições algébricas sobre e, f, g (SR) e E, F, G (SP) que podem ser
 * conferidas numericamente em qualquer ponto.
 *
 *   Conformidade   F = 0  e  E/e = G/g   ⇔  m_φ = m_λ  ⇔  ϖ = 0
 *   Equivalência   √(EG − F²) = √(eg − f²)  ⇔  σ = 1
 *   Equidistância  existe direção com escala 1  ⇔  b ≤ 1 ≤ a
 *
 * Nenhuma projeção pode ser conforme e equivalente ao mesmo tempo: m_φ = m_λ
 * com m_φ m_λ sen θ′ = 1 e θ′ = 90° forçaria m_φ = m_λ = 1 em toda parte, isto
 * é, uma isometria — impossível pelo Theorema Egregium, já que K = 1/(MN) ≠ 0 na
 * superfície e K = 0 no plano.
 */

import { analisarPonto } from './gauss.js';

const RAD = 180 / Math.PI;

/** Direção em que cada projeção equidistante preserva as distâncias. */
export const DIRECAO_EQUIDISTANTE = {
  equidistante_cilindrica: 'ao longo dos meridianos',
  conica_equidistante: 'ao longo dos meridianos',
  azimutal_equidistante: 'ao longo dos raios que partem do centro',
  sinusoidal: 'ao longo dos paralelos',
};

/** Avalia as três condições num ponto já analisado. */
export function avaliarPropriedades(resultado, tol = 1e-6) {
  if (!resultado || !resultado.valido) return null;
  const { mPhi, mLambda, sigma, a, b, varpi, plano, superficie } = resultado;

  const residuoF = Math.abs(plano.F) / Math.sqrt(plano.E * plano.G);
  const residuoRazao =
    Math.abs(plano.E / superficie.e - plano.G / superficie.g) /
    Math.max(plano.E / superficie.e, plano.G / superficie.g);
  const residuoConforme = Math.max(residuoF, residuoRazao);

  const residuoEquivalente = Math.abs(sigma - 1);

  const temDirecaoUnitaria = b <= 1 + tol && a >= 1 - tol;
  const residuoEquidistante = temDirecaoUnitaria
    ? 0
    : Math.min(Math.abs(a - 1), Math.abs(b - 1));

  return {
    conforme: {
      atende: residuoConforme < 1e-6,
      residuo: residuoConforme,
      detalhe: `|F|/√(EG) = ${residuoF.toExponential(2)}; |E/e − G/g| relativo = ${residuoRazao.toExponential(2)}; ϖ = ${(varpi * RAD).toFixed(4)}°`,
    },
    equivalente: {
      atende: residuoEquivalente < 1e-6,
      residuo: residuoEquivalente,
      detalhe: `σ = m_φ·m_λ·sen θ′ = ${sigma.toFixed(8)} (desvio de ${((sigma - 1) * 100).toFixed(4)} %)`,
    },
    equidistante: {
      atende: temDirecaoUnitaria,
      residuo: residuoEquidistante,
      detalhe: temDirecaoUnitaria
        ? `b = ${b.toFixed(6)} ≤ 1 ≤ a = ${a.toFixed(6)}: existe direção em verdadeira grandeza (m_φ = ${mPhi.toFixed(6)}, m_λ = ${mLambda.toFixed(6)})`
        : `o intervalo de escalas [${b.toFixed(6)}, ${a.toFixed(6)}] não contém 1: nenhuma direção está em verdadeira grandeza`,
    },
  };
}

/**
 * Classificação global: percorre uma amostra de pontos do domínio e devolve o
 * pior resíduo de cada condição. É assim que se distingue uma projeção
 * conforme de uma que apenas por acaso tem m_φ = m_λ num ponto isolado.
 */
export function classificarGlobal(proj, { passoGraus = 15, latMax = 75 } = {}) {
  const lonMax = (proj.limiteLambda * 180) / Math.PI;
  const lon0 = (proj.lam0 * 180) / Math.PI;
  const passoLon = Math.min(passoGraus, lonMax / 4);
  const acc = {
    conforme: { atende: true, residuo: 0 },
    equivalente: { atende: true, residuo: 0 },
    equidistante: { atende: true, residuo: 0 },
    amostras: 0,
  };
  for (let g = -latMax; g <= latMax; g += passoGraus) {
    for (let l = -lonMax; l <= lonMax; l += passoLon) {
      const r = analisarPonto(proj, (g * Math.PI) / 180, ((lon0 + l) * Math.PI) / 180);
      const av = avaliarPropriedades(r);
      if (!av) continue;
      acc.amostras += 1;
      for (const chave of ['conforme', 'equivalente', 'equidistante']) {
        acc[chave].residuo = Math.max(acc[chave].residuo, av[chave].residuo);
        if (!av[chave].atende) acc[chave].atende = false;
      }
    }
  }
  acc.equidistante.direcao = DIRECAO_EQUIDISTANTE[proj.id] || null;
  return acc;
}
