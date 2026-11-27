/**
 * Theorema Egregium: por que a deformação é inevitável.
 *
 * Gauss demonstrou que a curvatura K é intrínseca — calculável só a partir de
 * e, f, g e suas derivadas, sem sair da superfície. Duas superfícies só admitem
 * correspondência isométrica se tiverem a mesma curvatura ponto a ponto. Como
 * K = 1/(MN) > 0 no elipsoide e K = 0 no plano, nenhuma projeção cartográfica
 * pode preservar todas as distâncias. Toda a disciplina decorre daí.
 */

import { DEG, criarSuperficie, curvaturaGaussiana, grandeNormal, raioMeridiano } from '../math/ellipsoid.js';
import { metros } from '../math/format.js';

export function criarEgregium(container) {
  container.innerHTML = `
    <div class="egregium">
      <div class="egregium-texto">
        <h2>Por que sempre há deformação</h2>
        <p>
          As três quantidades fundamentais não servem só para medir a deformação: elas
          <strong>explicam por que ela é obrigatória</strong>. Gauss provou, no
          <em>Theorema Egregium</em> (1827), que a curvatura de uma superfície pode ser
          calculada apenas a partir de e, f e g e de suas derivadas, sem nenhuma referência
          ao espaço em que a superfície está mergulhada. A curvatura é, portanto,
          <strong>intrínseca</strong>: quem vivesse dentro da superfície poderia medi-la.
        </p>
        <p>
          A consequência é imediata. Duas superfícies só podem ser postas em correspondência
          isométrica (isto é, com <em>todas</em> as distâncias preservadas) se tiverem a mesma
          curvatura em pontos correspondentes. No elipsoide de revolução,
        </p>
        <math display="block">
          <mrow><mi>K</mi><mo>=</mo><mfrac><mn>1</mn><mrow><mi>M</mi><mi>N</mi></mrow></mfrac></mrow>
        </math>
        <p>
          é sempre positiva; no plano, K = 0 em toda parte. Logo <strong>nenhuma projeção
          cartográfica pode ser isométrica</strong>. Preservar tudo é impossível: resta escolher
          o que preservar (ângulos, nas conformes; áreas, nas equivalentes; distâncias em certas
          direções, nas equidistantes) e saber medir o que se perdeu. Medir o que se perdeu é,
          precisamente, calcular E, F e G e compará-los com e, f e g.
        </p>
        <p class="egregium-corolario">
          É por isso que, no verificador de propriedades, nenhuma projeção jamais acende dois
          semáforos ao mesmo tempo: conformidade (m<sub>φ</sub> = m<sub>λ</sub>) somada a equivalência
          (m<sub>φ</sub>·m<sub>λ</sub>·sen θ′ = 1) com θ′ = 90° obrigaria m<sub>φ</sub> = m<sub>λ</sub> = 1 em
          todo ponto: uma isometria, que o teorema proíbe.
        </p>
      </div>
      <aside class="egregium-quadro">
        <h3>Curvatura no ponto selecionado</h3>
        <dl data-curvatura></dl>
        <p class="egregium-nota">
          O raio médio de curvatura de Gauss, R<sub>m</sub> = √(MN), é o raio da esfera que melhor
          aproxima o elipsoide localmente, a mesma esfera usada pelas projeções que não
          têm forma elipsoidal fechada.
        </p>
      </aside>
    </div>`;

  const alvo = container.querySelector('[data-curvatura]');

  function atualizar({ estado, resultado }) {
    const sup = criarSuperficie(estado.superficie);
    const phi = (resultado && resultado.valido ? resultado.phi * (180 / Math.PI) : estado.lat) * DEG;
    const M = raioMeridiano(sup, phi);
    const N = grandeNormal(sup, phi);
    const K = curvaturaGaussiana(sup, phi);
    alvo.innerHTML = `
      <div><dt>Superfície</dt><dd>${sup.nome}</dd></div>
      <div><dt>M</dt><dd>${metros(M)}</dd></div>
      <div><dt>N</dt><dd>${metros(N)}</dd></div>
      <div><dt>R<sub>m</sub> = √(MN)</dt><dd>${metros(Math.sqrt(M * N))}</dd></div>
      <div><dt>K = 1/(MN)</dt><dd>${K.toExponential(6)} m⁻²</dd></div>
      <div><dt>K no plano</dt><dd>0, exatamente</dd></div>`;
  }

  return { atualizar };
}
