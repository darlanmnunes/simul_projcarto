/**
 * Painel numérico das quantidades fundamentais de Gauss.
 *
 * Mostra, lado a lado, os coeficientes da primeira forma fundamental na
 * superfície de referência (e, f, g) e no plano (E, F, G), e a cadeia de
 * deformações que deles decorre, na notação da disciplina EAM 431. As
 * fórmulas são escritas em MathML nativo — sem nenhuma biblioteca — e os
 * valores do ponto selecionado aparecem substituídos logo abaixo de cada uma.
 */

import { RAD } from '../math/ellipsoid.js';
import { cientifico, graus, gms, metros, num, percentual, ppm } from '../math/format.js';
import { htmlComIndices } from './simbolos.js';

export function criarPainelQFG(container) {
  container.innerHTML = esqueleto();
  const campos = {};
  for (const node of container.querySelectorAll('[data-campo]')) {
    campos[node.dataset.campo] = node;
  }

  function definir(chave, texto) {
    if (campos[chave]) campos[chave].textContent = texto;
  }

  function atualizar({ resultado, proj }) {
    const aviso = container.querySelector('[data-aviso]');
    if (!resultado || !resultado.valido) {
      aviso.hidden = false;
      aviso.textContent =
        resultado && resultado.motivo === 'fora-do-dominio'
          ? 'O ponto está fora do domínio desta projeção: escolha outro ponto ou outra projeção.'
          : 'Ponto sobre o polo: g = N²cos²φ se anula e a escala no paralelo é indefinida.';
      container.querySelector('[data-valores]').hidden = true;
      return;
    }
    aviso.hidden = true;
    container.querySelector('[data-valores]').hidden = false;

    const { superficie: s, plano: pl } = resultado;

    definir('ponto-lat', gms(resultado.phi, true));
    definir('ponto-lon', gms(resultado.lam, false));
    definir('M', metros(s.M));
    definir('N', metros(s.N));
    definir('e', cientifico(s.e));
    definir('f', '0');
    definir('g', cientifico(s.g));
    definir('discSup', cientifico(s.disc));
    definir('raizDiscSup', cientifico(s.raizDisc));

    definir('E', cientifico(pl.E));
    definir('F', cientifico(pl.F));
    definir('G', cientifico(pl.G));
    definir('discPlano', cientifico(pl.disc));
    definir('raizDiscPlano', cientifico(Math.sqrt(Math.max(0, pl.disc))));

    definir('mPhi', num(resultado.mPhi, 8));
    definir('mPhi-ppm', ppm(resultado.mPhi));
    definir('mLambda', num(resultado.mLambda, 8));
    definir('mLambda-ppm', ppm(resultado.mLambda));
    definir('theta', graus(resultado.theta, 5));
    definir('desvio-theta', graus(resultado.theta - Math.PI / 2, 5));
    definir('a', num(resultado.a, 8));
    definir('b', num(resultado.b, 8));
    definir('varpi', graus(resultado.varpi, 5));
    definir('sigma', num(resultado.sigma, 8));
    definir('sigma-desvio', percentual(resultado.sigma - 1));
    definir('azimute', graus(resultado.azimuteMaxDeformacao, 3));
    definir('convergencia', graus(resultado.convergencia, 4));
    definir('K', `${resultado.curvaturaGaussiana.toExponential(4)} m⁻²`);

    definir('sub-mPhi', `√${cientifico(pl.E, 4)} / √${cientifico(s.e, 4)} = ${num(resultado.mPhi, 6)}`);
    definir('sub-mLambda', `√${cientifico(pl.G, 4)} / √${cientifico(s.g, 4)} = ${num(resultado.mLambda, 6)}`);
    definir(
      'sub-theta',
      `cos θ′ = ${cientifico(pl.F, 4)} / ${cientifico(Math.sqrt(pl.E * pl.G), 4)} → θ′ = ${(resultado.theta * RAD).toFixed(4)}°`,
    );
    definir(
      'sub-sigma',
      `${num(resultado.mPhi, 6)} × ${num(resultado.mLambda, 6)} × ${num(resultado.senTheta, 6)} = ${num(resultado.sigma, 6)}`,
    );
    definir(
      'sub-varpi',
      `2 × arcsen[(${num(resultado.a, 6)} − ${num(resultado.b, 6)}) / (${num(resultado.a, 6)} + ${num(resultado.b, 6)})] = ${(resultado.varpi * RAD).toFixed(4)}°`,
    );

    const notaEsferica = container.querySelector('[data-nota-esferica]');
    notaEsferica.hidden = !proj.modoEsferico;
  }

  return { atualizar };
}

/* ------------------------------------------------------------ marcação */

const linha = (rotulo, campo, extra = '') => `
  <div class="qfg-linha">
    <dt>${htmlComIndices(rotulo)}</dt>
    <dd><span class="qfg-valor" data-campo="${campo}">—</span>${
      extra ? `<span class="qfg-extra" data-campo="${extra}"></span>` : ''
    }</dd>
  </div>`;

function esqueleto() {
  return `
  <p class="qfg-aviso" data-aviso hidden></p>
  <div data-valores>
    <div class="qfg-ponto">
      <span data-campo="ponto-lat">—</span>
      <span data-campo="ponto-lon">—</span>
    </div>

    <section class="qfg-bloco">
      <h3>Na superfície de referência</h3>
      ${formulaPrimeiraForma()}
      <dl class="qfg-lista">
        ${linha('e = M²', 'e')}
        ${linha('f', 'f')}
        ${linha('g = N² cos²φ', 'g')}
        ${linha('eg − f²', 'discSup')}
        ${linha('√(eg − f²) = M·N·cos φ', 'raizDiscSup')}
        ${linha('M - raio de curvatura da seção meridiana', 'M')}
        ${linha('N - raio de curvatura do primeiro vertical', 'N')}
      </dl>
      <p class="qfg-comentario">
        f = 0 diz que meridianos e paralelos se cortam em ângulo reto sobre o elipsoide.
        Guarde √(eg − f²): é a área do elemento diferencial da superfície.
      </p>
    </section>

    <section class="qfg-bloco">
      <h3>No plano de projeção</h3>
      ${formulaPlano()}
      <dl class="qfg-lista">
        ${linha('E = (∂x/∂φ)² + (∂y/∂φ)²', 'E')}
        ${linha('F = (∂x/∂φ)(∂x/∂λ) + (∂y/∂φ)(∂y/∂λ)', 'F')}
        ${linha('G = (∂x/∂λ)² + (∂y/∂λ)²', 'G')}
        ${linha('EG − F²', 'discPlano')}
        ${linha('√(EG − F²)', 'raizDiscPlano')}
      </dl>
      <p class="qfg-comentario" data-nota-esferica hidden>
        Esta projeção não tem forma elipsoidal fechada: os valores acima foram calculados
        sobre a esfera de raio médio de Gauss no ponto central.
      </p>
    </section>

    <section class="qfg-bloco">
      <h3>Deformações que daí decorrem</h3>
      ${formulaDeformacoes()}
      <dl class="qfg-lista qfg-lista-destaque">
        ${linha('m_φ - fator de escala no meridiano', 'mPhi', 'mPhi-ppm')}
        ${linha('m_λ - fator de escala no paralelo', 'mLambda', 'mLambda-ppm')}
        ${linha('θ′ - ângulo entre as imagens', 'theta', 'desvio-theta')}
        ${linha('a - semieixo maior de Tissot', 'a')}
        ${linha('b - semieixo menor de Tissot', 'b')}
        ${linha('ϖ - deformação angular máxima', 'varpi')}
        ${linha('σ - fator de área', 'sigma', 'sigma-desvio')}
        ${linha('azimute da máxima deformação', 'azimute')}
        ${linha('inclinação da imagem do meridiano', 'convergencia')}
        ${linha('K - curvatura gaussiana da superfície', 'K')}
      </dl>
      <dl class="qfg-substituicoes">
        <div><dt>m<sub>φ</sub></dt><dd data-campo="sub-mPhi"></dd></div>
        <div><dt>m<sub>λ</sub></dt><dd data-campo="sub-mLambda"></dd></div>
        <div><dt>θ′</dt><dd data-campo="sub-theta"></dd></div>
        <div><dt>σ</dt><dd data-campo="sub-sigma"></dd></div>
        <div><dt>ϖ</dt><dd data-campo="sub-varpi"></dd></div>
      </dl>
    </section>
  </div>`;
}

/* --------------------------------------------------------------- MathML */

const mi = (s) => `<mi>${s}</mi>`;
const mo = (s) => `<mo>${s}</mo>`;
const mn = (s) => `<mn>${s}</mn>`;
const sup = (base, expoente) => `<msup>${base}${expoente}</msup>`;
const sub = (base, indice) => `<msub>${base}${indice}</msub>`;
const frac = (a, b) => `<mfrac>${a}${b}</mfrac>`;
const mPhi = sub(mi('m'), mi('φ'));
const mLambda = sub(mi('m'), mi('λ'));
const raiz = (a) => `<msqrt>${a}</msqrt>`;
const linhaMath = (conteudo) => `<math display="block">${conteudo}</math>`;

function formulaPrimeiraForma() {
  return linhaMath(
    `<mrow>${sup(mi('ds'), mn(2))}${mo('=')}${mi('e')}${sup(mi('dφ'), mn(2))}${mo('+')}` +
      `${mn(2)}${mi('f')}${mi('dφ')}${mi('dλ')}${mo('+')}${mi('g')}${sup(mi('dλ'), mn(2))}</mrow>`,
  );
}

function formulaPlano() {
  return (
    linhaMath(
      `<mrow>${mi('E')}${mo('=')}${sup('<mrow><mo>(</mo><mfrac><mi>∂x</mi><mi>∂φ</mi></mfrac><mo>)</mo></mrow>', mn(2))}` +
        `${mo('+')}${sup('<mrow><mo>(</mo><mfrac><mi>∂y</mi><mi>∂φ</mi></mfrac><mo>)</mo></mrow>', mn(2))}</mrow>`,
    ) +
    linhaMath(
      `<mrow>${mi('F')}${mo('=')}<mfrac><mi>∂x</mi><mi>∂φ</mi></mfrac><mfrac><mi>∂x</mi><mi>∂λ</mi></mfrac>` +
        `${mo('+')}<mfrac><mi>∂y</mi><mi>∂φ</mi></mfrac><mfrac><mi>∂y</mi><mi>∂λ</mi></mfrac></mrow>`,
    ) +
    linhaMath(
      `<mrow>${mi('G')}${mo('=')}${sup('<mrow><mo>(</mo><mfrac><mi>∂x</mi><mi>∂λ</mi></mfrac><mo>)</mo></mrow>', mn(2))}` +
        `${mo('+')}${sup('<mrow><mo>(</mo><mfrac><mi>∂y</mi><mi>∂λ</mi></mfrac><mo>)</mo></mrow>', mn(2))}</mrow>`,
    )
  );
}

function formulaDeformacoes() {
  return (
    linhaMath(
      `<mrow>${mPhi}${mo('=')}${frac(raiz(mi('E')), raiz(mi('e')))}${mo('&#x2003;')}` +
        `${mLambda}${mo('=')}${frac(raiz(mi('G')), raiz(mi('g')))}${mo('&#x2003;')}` +
        `<mrow><mi>cos</mi><mi>θ′</mi></mrow>${mo('=')}${frac(mi('F'), raiz(`${mi('E')}${mi('G')}`))}</mrow>`,
    ) +
    linhaMath(
      `<mrow>${mi('σ')}${mo('=')}${mPhi}${mLambda}<mrow><mi>sen</mi><mi>θ′</mi></mrow>${mo('=')}` +
        `${frac(raiz(`${mi('E')}${mi('G')}${mo('&#x2212;')}${sup(mi('F'), mn(2))}`), raiz(`${mi('e')}${mi('g')}${mo('&#x2212;')}${sup(mi('f'), mn(2))}`))}</mrow>`,
    ) +
    linhaMath(
      `<mrow><mi>sen</mi><mrow><mo>(</mo>${frac(mi('ϖ'), mn(2))}<mo>)</mo></mrow>${mo('=')}` +
        `${frac(`<mrow>${mi('a')}${mo('&#x2212;')}${mi('b')}</mrow>`, `<mrow>${mi('a')}${mo('+')}${mi('b')}</mrow>`)}</mrow>`,
    )
  );
}
