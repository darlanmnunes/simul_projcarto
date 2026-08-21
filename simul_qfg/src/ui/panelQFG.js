/**
 * Painel numérico das quantidades fundamentais de Gauss.
 *
 * Mostra, lado a lado, os coeficientes da primeira forma fundamental na
 * superfície e no plano, e a cadeia de deformações que deles decorre. As
 * fórmulas são escritas em MathML nativo — sem nenhuma biblioteca — e os
 * valores do ponto selecionado aparecem substituídos logo abaixo de cada uma.
 */

import { RAD } from '../math/ellipsoid.js';
import { cientifico, graus, gms, metros, num, percentual, ppm } from '../math/format.js';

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
          ? 'O ponto está fora do domínio desta projeção — escolha outro ponto ou outra projeção.'
          : 'Ponto sobre o polo: G = N²cos²φ se anula e a escala no paralelo é indefinida.';
      container.querySelector('[data-valores]').hidden = true;
      return;
    }
    aviso.hidden = true;
    container.querySelector('[data-valores]').hidden = false;

    const { superficie: s, plano: p } = resultado;

    definir('ponto-lat', gms(resultado.phi, true));
    definir('ponto-lon', gms(resultado.lam, false));
    definir('M', metros(s.M));
    definir('N', metros(s.N));
    definir('E', cientifico(s.E));
    definir('F', '0');
    definir('G', cientifico(s.G));
    definir('discSup', cientifico(s.disc));
    definir('raizDiscSup', cientifico(s.raizDisc));

    definir('El', cientifico(p.E));
    definir('Fl', cientifico(p.F));
    definir('Gl', cientifico(p.G));
    definir('discPlano', cientifico(p.disc));
    definir('raizDiscPlano', cientifico(Math.sqrt(Math.max(0, p.disc))));

    definir('h', num(resultado.h, 8));
    definir('h-ppm', ppm(resultado.h));
    definir('k', num(resultado.k, 8));
    definir('k-ppm', ppm(resultado.k));
    definir('theta', graus(resultado.theta, 5));
    definir('desvio-theta', graus(resultado.theta - Math.PI / 2, 5));
    definir('a', num(resultado.a, 8));
    definir('b', num(resultado.b, 8));
    definir('omega', graus(resultado.omega, 5));
    definir('p', num(resultado.p, 8));
    definir('p-desvio', percentual(resultado.p - 1));
    definir('azimute', graus(resultado.azimuteMaxDeformacao, 3));
    definir('convergencia', graus(resultado.convergencia, 4));
    definir('K', `${resultado.curvaturaGaussiana.toExponential(4)} m⁻²`);

    definir('sub-h', `√${cientifico(p.E, 4)} / √${cientifico(s.E, 4)} = ${num(resultado.h, 6)}`);
    definir('sub-k', `√${cientifico(p.G, 4)} / √${cientifico(s.G, 4)} = ${num(resultado.k, 6)}`);
    definir(
      'sub-theta',
      `cos θ′ = ${cientifico(p.F, 4)} / ${cientifico(Math.sqrt(p.E * p.G), 4)} → θ′ = ${(resultado.theta * RAD).toFixed(4)}°`,
    );
    definir(
      'sub-p',
      `${num(resultado.h, 6)} × ${num(resultado.k, 6)} × ${num(resultado.senTheta, 6)} = ${num(resultado.p, 6)}`,
    );
    definir(
      'sub-omega',
      `2 · arcsen[(${num(resultado.a, 6)} − ${num(resultado.b, 6)}) / (${num(resultado.a, 6)} + ${num(resultado.b, 6)})] = ${(resultado.omega * RAD).toFixed(4)}°`,
    );

    const notaEsferica = container.querySelector('[data-nota-esferica]');
    notaEsferica.hidden = !proj.modoEsferico;
  }

  return { atualizar };
}

/* ------------------------------------------------------------ marcação */

const linha = (rotulo, campo, extra = '') => `
  <div class="qfg-linha">
    <dt>${rotulo}</dt>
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
        ${linha('E = M²', 'E')}
        ${linha('F', 'F')}
        ${linha('G = N² cos²φ', 'G')}
        ${linha('EG − F²', 'discSup')}
        ${linha('√(EG − F²) = M·N·cos φ', 'raizDiscSup')}
        ${linha('M — raio de curvatura meridiano', 'M')}
        ${linha('N — grande normal', 'N')}
      </dl>
      <p class="qfg-comentario">
        F = 0 diz que meridianos e paralelos se cortam em ângulo reto sobre o elipsoide.
        Guarde √(EG − F²): é a área do elemento diferencial da superfície.
      </p>
    </section>

    <section class="qfg-bloco">
      <h3>No plano de projeção</h3>
      ${formulaPlano()}
      <dl class="qfg-lista">
        ${linha('E′ = (∂x/∂φ)² + (∂y/∂φ)²', 'El')}
        ${linha('F′ = (∂x/∂φ)(∂x/∂λ) + (∂y/∂φ)(∂y/∂λ)', 'Fl')}
        ${linha('G′ = (∂x/∂λ)² + (∂y/∂λ)²', 'Gl')}
        ${linha('E′G′ − F′²', 'discPlano')}
        ${linha('√(E′G′ − F′²)', 'raizDiscPlano')}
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
        ${linha('h — escala no meridiano', 'h', 'h-ppm')}
        ${linha('k — escala no paralelo', 'k', 'k-ppm')}
        ${linha('θ′ — ângulo entre as imagens', 'theta', 'desvio-theta')}
        ${linha('a — semieixo maior de Tissot', 'a')}
        ${linha('b — semieixo menor de Tissot', 'b')}
        ${linha('ω — deformação angular máxima', 'omega')}
        ${linha('p — escala areal', 'p', 'p-desvio')}
        ${linha('azimute da máxima deformação', 'azimute')}
        ${linha('inclinação da imagem do meridiano', 'convergencia')}
        ${linha('K — curvatura gaussiana da superfície', 'K')}
      </dl>
      <dl class="qfg-substituicoes">
        <div><dt>h</dt><dd data-campo="sub-h"></dd></div>
        <div><dt>k</dt><dd data-campo="sub-k"></dd></div>
        <div><dt>θ′</dt><dd data-campo="sub-theta"></dd></div>
        <div><dt>p</dt><dd data-campo="sub-p"></dd></div>
        <div><dt>ω</dt><dd data-campo="sub-omega"></dd></div>
      </dl>
    </section>
  </div>`;
}

/* --------------------------------------------------------------- MathML */

const mi = (s) => `<mi>${s}</mi>`;
const mo = (s) => `<mo>${s}</mo>`;
const mn = (s) => `<mn>${s}</mn>`;
const sup = (base, expoente) => `<msup>${base}${expoente}</msup>`;
const frac = (a, b) => `<mfrac>${a}${b}</mfrac>`;
const raiz = (a) => `<msqrt>${a}</msqrt>`;
const linhaMath = (conteudo) => `<math display="block">${conteudo}</math>`;

function formulaPrimeiraForma() {
  return linhaMath(
    `<mrow>${sup(mi('ds'), mn(2))}${mo('=')}${mi('E')}${sup(mi('dφ'), mn(2))}${mo('+')}` +
      `${mn(2)}${mi('F')}${mi('dφ')}${mi('dλ')}${mo('+')}${mi('G')}${sup(mi('dλ'), mn(2))}</mrow>`,
  );
}

function formulaPlano() {
  return (
    linhaMath(
      `<mrow>${mi('E′')}${mo('=')}${sup('<mrow><mo>(</mo><mfrac><mi>∂x</mi><mi>∂φ</mi></mfrac><mo>)</mo></mrow>', mn(2))}` +
        `${mo('+')}${sup('<mrow><mo>(</mo><mfrac><mi>∂y</mi><mi>∂φ</mi></mfrac><mo>)</mo></mrow>', mn(2))}</mrow>`,
    ) +
    linhaMath(
      `<mrow>${mi('F′')}${mo('=')}<mfrac><mi>∂x</mi><mi>∂φ</mi></mfrac><mfrac><mi>∂x</mi><mi>∂λ</mi></mfrac>` +
        `${mo('+')}<mfrac><mi>∂y</mi><mi>∂φ</mi></mfrac><mfrac><mi>∂y</mi><mi>∂λ</mi></mfrac></mrow>`,
    ) +
    linhaMath(
      `<mrow>${mi('G′')}${mo('=')}${sup('<mrow><mo>(</mo><mfrac><mi>∂x</mi><mi>∂λ</mi></mfrac><mo>)</mo></mrow>', mn(2))}` +
        `${mo('+')}${sup('<mrow><mo>(</mo><mfrac><mi>∂y</mi><mi>∂λ</mi></mfrac><mo>)</mo></mrow>', mn(2))}</mrow>`,
    )
  );
}

function formulaDeformacoes() {
  return (
    linhaMath(
      `<mrow>${mi('h')}${mo('=')}${frac(raiz(mi('E′')), raiz(mi('E')))}${mo('&#x2003;')}` +
        `${mi('k')}${mo('=')}${frac(raiz(mi('G′')), raiz(mi('G')))}${mo('&#x2003;')}` +
        `<mrow><mi>cos</mi><mi>θ′</mi></mrow>${mo('=')}${frac(mi('F′'), raiz(`${mi('E′')}${mi('G′')}`))}</mrow>`,
    ) +
    linhaMath(
      `<mrow>${mi('p')}${mo('=')}${mi('h')}${mi('k')}<mrow><mi>sen</mi><mi>θ′</mi></mrow>${mo('=')}` +
        `${frac(raiz(`${mi('E′')}${mi('G′')}${mo('&#x2212;')}${sup(mi('F′'), mn(2))}`), raiz(`${mi('E')}${mi('G')}${mo('&#x2212;')}${sup(mi('F'), mn(2))}`))}</mrow>`,
    ) +
    linhaMath(
      `<mrow><mi>sen</mi><mrow><mo>(</mo>${frac(mi('ω'), mn(2))}<mo>)</mo></mrow>${mo('=')}` +
        `${frac(`<mrow>${mi('a')}${mo('&#x2212;')}${mi('b')}</mrow>`, `<mrow>${mi('a')}${mo('+')}${mi('b')}</mrow>`)}</mrow>`,
    )
  );
}
