/**
 * Verificação das propriedades especiais a partir das QFG.
 *
 * As três propriedades clássicas não são definições geométricas vagas: são
 * condições algébricas sobre E, F, G e E′, F′, G′ que podem ser conferidas
 * numericamente em qualquer ponto.
 *
 *   Conformidade   F′ = 0  e  E′/E = G′/G   ⇔  h = k  ⇔  ω = 0
 *   Equivalência   √(E′G′ − F′²) = √(EG − F²)  ⇔  p = 1
 *   Equidistância  existe direção com escala 1  ⇔  b ≤ 1 ≤ a
 *
 * Nenhuma projeção pode ser conforme e equivalente ao mesmo tempo: h = k com
 * hk sen θ′ = 1 e θ′ = 90° forçaria h = k = 1 em toda parte, isto é, uma
 * isometria — impossível pelo Theorema Egregium, já que K = 1/(MN) ≠ 0 na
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
  const { h, k, p, a, b, omega, plano, superficie } = resultado;

  const residuoF = Math.abs(plano.F) / Math.sqrt(plano.E * plano.G);
  const residuoRazao =
    Math.abs(plano.E / superficie.E - plano.G / superficie.G) /
    Math.max(plano.E / superficie.E, plano.G / superficie.G);
  const residuoConforme = Math.max(residuoF, residuoRazao);

  const residuoEquivalente = Math.abs(p - 1);

  const temDirecaoUnitaria = b <= 1 + tol && a >= 1 - tol;
  const residuoEquidistante = temDirecaoUnitaria
    ? 0
    : Math.min(Math.abs(a - 1), Math.abs(b - 1));

  return {
    conforme: {
      atende: residuoConforme < 1e-6,
      residuo: residuoConforme,
      detalhe: `|F′|/√(E′G′) = ${residuoF.toExponential(2)} · |E′/E − G′/G| relativo = ${residuoRazao.toExponential(2)} · ω = ${(omega * RAD).toFixed(4)}°`,
    },
    equivalente: {
      atende: residuoEquivalente < 1e-6,
      residuo: residuoEquivalente,
      detalhe: `p = h·k·sen θ′ = ${p.toFixed(8)} (desvio de ${((p - 1) * 100).toFixed(4)} %)`,
    },
    equidistante: {
      atende: temDirecaoUnitaria,
      residuo: residuoEquidistante,
      detalhe: temDirecaoUnitaria
        ? `b = ${b.toFixed(6)} ≤ 1 ≤ a = ${a.toFixed(6)}: existe direção em verdadeira grandeza (h = ${h.toFixed(6)}, k = ${k.toFixed(6)})`
        : `o intervalo de escalas [${b.toFixed(6)}, ${a.toFixed(6)}] não contém 1: nenhuma direção está em verdadeira grandeza`,
    },
  };
}

/**
 * Classificação global: percorre uma amostra de pontos do domínio e devolve o
 * pior resíduo de cada condição. É assim que se distingue uma projeção
 * conforme de uma que apenas por acaso tem h = k num ponto isolado.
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
