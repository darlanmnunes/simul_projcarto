/**
 * Lupa diferencial: o elemento infinitesimal antes e depois da projeção.
 *
 * À esquerda, sobre a superfície de referência, um círculo de raio ρ e o
 * retângulo paramétrico de lados √e·dφ = M·dφ e √g·dλ = N·cos φ·dλ, que se
 * cortam em ângulo reto porque f = 0.
 *
 * À direita, no plano, as imagens desses mesmos elementos: o círculo vira a
 * indicatriz de Tissot, de semieixos a e b; o retângulo vira um paralelogramo
 * de lados √E·dφ e √G·dλ, formando o ângulo θ′ — cujo desvio de 90° é
 * exatamente a assinatura de F ≠ 0. Notação: e, f, g na SR; E, F, G na SP.
 *
 * Ambos os painéis usam a MESMA escala de desenho, de modo que a diferença de
 * tamanho entre eles é a própria deformação.
 */

import { RAD } from '../math/ellipsoid.js';
import { preencherTextoSvg } from './simbolos.js';

const NS = 'http://www.w3.org/2000/svg';
const LADO = 320;
const CENTRO = LADO / 2;
const RAIO = 62;

export function criarLupa(container) {
  const svg = el('svg', {
    viewBox: `0 0 ${LADO * 2 + 24} ${LADO + 34}`,
    class: 'lupa-svg',
    role: 'img',
  });
  const titulo = el('title', {});
  svg.append(titulo);
  container.append(svg);

  function atualizar({ resultado }) {
    svg.textContent = '';
    svg.append(titulo);
    if (!resultado || !resultado.valido) {
      titulo.textContent = 'Ponto fora do domínio da projeção.';
      svg.append(
        el(
          'text',
          { x: LADO, y: CENTRO, 'text-anchor': 'middle', class: 'lupa-aviso' },
          'Ponto fora do domínio desta projeção.',
        ),
      );
      return;
    }

    const { superficie: sup, jacobiano: jac, a, b, theta, mPhi, mLambda } = resultado;
    const razaoParalelo = (sup.N * Math.cos(resultado.phi)) / sup.M;

    // vetores-imagem, na escala do desenho (ver cabeçalho do módulo)
    const escalaBase = RAIO / sup.M;
    const uX = jac.xPhi * escalaBase;
    const uY = jac.yPhi * escalaBase;
    const vX = jac.xLam * escalaBase;
    const vY = jac.yLam * escalaBase;

    const maior = Math.max(1, a, Math.hypot(uX, uY) / RAIO, Math.hypot(vX, vY) / RAIO, razaoParalelo);
    const f = 1 / maior;

    titulo.textContent =
      `Elemento diferencial em φ = ${(resultado.phi * RAD).toFixed(2)}°, ` +
      `λ = ${(resultado.lam * RAD).toFixed(2)}°: círculo de raio unitário na superfície e ` +
      `elipse de semieixos a = ${a.toFixed(4)} e b = ${b.toFixed(4)} no plano.`;

    svg.append(painelSuperficie(0, f, razaoParalelo, { ...sup, phi: resultado.phi }));
    svg.append(painelPlano(LADO + 24, f, { uX, uY, vX, vY }, resultado));
    svg.append(
      el(
        'text',
        { x: LADO + 12, y: LADO + 28, 'text-anchor': 'middle', class: 'lupa-nota' },
        `escala do desenho ×${f.toFixed(2)} | m_φ = ${mPhi.toFixed(4)} | m_λ = ${mLambda.toFixed(4)} | θ′ = ${(theta * RAD).toFixed(3)}°`,
      ),
    );
  }

  return {
    atualizar,
    exportarSVG() {
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', NS);
      aplicarEstilosInline(clone);
      return `<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`;
    },
  };
}

/* ------------------------------------------------------------- painéis */

function painelSuperficie(x0, f, razaoParalelo, sup) {
  const g = el('g', { transform: `translate(${x0} 0)` });
  g.append(
    moldura(
      'Na superfície de referência',
      'f = 0: meridiano ⟂ paralelo',
      `M = ${(sup.M / 1000).toFixed(3)} km | N cos φ = ${((sup.N * Math.cos(sup.phi ?? 0)) / 1000 || 0).toFixed(3)} km`,
    ),
  );

  const meia = RAIO * f;
  const meiaLam = RAIO * f * razaoParalelo;

  // retângulo paramétrico: lados √e·dφ (vertical) e √g·dλ (horizontal)
  g.append(
    el('rect', {
      x: CENTRO - meiaLam,
      y: CENTRO - meia,
      width: 2 * meiaLam,
      height: 2 * meia,
      class: 'lupa-parametrico',
    }),
  );
  // marca de ângulo reto
  g.append(
    el('path', {
      d: `M ${CENTRO + 14} ${CENTRO} L ${CENTRO + 14} ${CENTRO - 14} L ${CENTRO} ${CENTRO - 14}`,
      class: 'lupa-angulo-reto',
    }),
  );
  // círculo unitário
  g.append(el('circle', { cx: CENTRO, cy: CENTRO, r: RAIO * f, class: 'lupa-circulo' }));

  g.append(seta(CENTRO, CENTRO, CENTRO, CENTRO - meia, 'lupa-eixo'));
  g.append(seta(CENTRO, CENTRO, CENTRO + meiaLam, CENTRO, 'lupa-eixo'));
  g.append(
    el(
      'text',
      { x: CENTRO, y: CENTRO - meia - 10, class: 'lupa-rotulo', 'text-anchor': 'middle' },
      '√e·dφ = M·dφ',
    ),
  );
  g.append(rotuloJunto('√g·dλ = N cos φ·dλ', CENTRO + meiaLam, CENTRO, 16));
  g.append(
    el(
      'text',
      { x: CENTRO, y: LADO - 16, class: 'lupa-rotulo', 'text-anchor': 'middle' },
      'tracejado: retângulo paramétrico | azul: círculo unitário',
    ),
  );
  return g;
}

function painelPlano(x0, f, vetores, r) {
  const g = el('g', { transform: `translate(${x0} 0)` });
  g.append(
    moldura(
      'No plano de projeção',
      `θ′ = ${(r.theta * RAD).toFixed(3)}° | ϖ = ${(r.varpi * RAD).toFixed(3)}°`,
      `a = ${r.a.toFixed(4)} | b = ${r.b.toFixed(4)} | σ = a·b = ${r.sigma.toFixed(4)}`,
    ),
  );

  // o eixo y da tela cresce para baixo: as componentes y são espelhadas
  const u = { x: vetores.uX * f, y: -vetores.uY * f };
  const v = { x: vetores.vX * f, y: -vetores.vY * f };

  // paralelogramo-imagem do retângulo paramétrico
  const cantos = [
    [CENTRO - u.x - v.x, CENTRO - u.y - v.y],
    [CENTRO + u.x - v.x, CENTRO + u.y - v.y],
    [CENTRO + u.x + v.x, CENTRO + u.y + v.y],
    [CENTRO - u.x + v.x, CENTRO - u.y + v.y],
  ];
  g.append(
    el('polygon', {
      points: cantos.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '),
      class: 'lupa-parametrico',
    }),
  );

  // indicatriz de Tissot
  g.append(
    el('ellipse', {
      cx: CENTRO,
      cy: CENTRO,
      rx: Math.max(0.5, r.a * RAIO * f),
      ry: Math.max(0.5, r.b * RAIO * f),
      transform: `rotate(${(-r.anguloEixoMaiorPlano * RAD).toFixed(3)} ${CENTRO} ${CENTRO})`,
      class: 'lupa-elipse',
    }),
  );

  // semieixos a e b
  const ang = -r.anguloEixoMaiorPlano;
  const eixo = (comprimento, giro, classe) =>
    el('line', {
      x1: CENTRO,
      y1: CENTRO,
      x2: CENTRO + comprimento * RAIO * f * Math.cos(ang + giro),
      y2: CENTRO + comprimento * RAIO * f * Math.sin(ang + giro),
      class: classe,
    });
  g.append(eixo(r.a, 0, 'lupa-semieixo-a'));
  g.append(eixo(r.b, Math.PI / 2, 'lupa-semieixo-b'));

  // imagens do meridiano e do paralelo
  g.append(seta(CENTRO, CENTRO, CENTRO + u.x, CENTRO + u.y, 'lupa-eixo'));
  g.append(seta(CENTRO, CENTRO, CENTRO + v.x, CENTRO + v.y, 'lupa-eixo'));

  // arco de θ′ entre as duas imagens
  const raioArco = 26;
  const angU = Math.atan2(u.y, u.x);
  const angV = Math.atan2(v.y, v.x);
  g.append(
    el('path', {
      d: arco(CENTRO, CENTRO, raioArco, angU, angV),
      class: 'lupa-arco',
    }),
  );

  g.append(rotuloJunto('√E·dφ', CENTRO + u.x, CENTRO + u.y, -8));
  g.append(rotuloJunto('√G·dλ', CENTRO + v.x, CENTRO + v.y, 14));
  // as letras ficam SOBRE os semieixos, a meio caminho: nas pontas elas
  // colidiriam com as setas das imagens do meridiano e do paralelo
  g.append(rotuloNaPonta('a', r.a * RAIO * f * 0.55, ang, 'lupa-rotulo-a'));
  g.append(rotuloNaPonta('b', r.b * RAIO * f * 0.55, ang + Math.PI / 2, 'lupa-rotulo-b'));
  g.append(
    el(
      'text',
      { x: CENTRO, y: LADO - 16, class: 'lupa-rotulo', 'text-anchor': 'middle' },
      'tracejado: imagem do retângulo | vermelho: indicatriz de Tissot',
    ),
  );
  return g;
}

/* ---------------------------------------------------------- utilitários */

function moldura(titulo, subtitulo, segundaLinha) {
  const g = el('g', {});
  g.append(el('rect', { x: 1, y: 1, width: LADO - 2, height: LADO - 2, class: 'lupa-moldura' }));
  g.append(el('text', { x: 14, y: 24, class: 'lupa-titulo' }, titulo));
  g.append(el('text', { x: 14, y: 42, class: 'lupa-subtitulo' }, subtitulo));
  if (segundaLinha) {
    g.append(el('text', { x: 14, y: 58, class: 'lupa-subtitulo' }, segundaLinha));
  }
  return g;
}

/** Rótulo de uma letra na ponta de um semieixo, ancorado conforme a direção. */
function rotuloNaPonta(texto, distancia, angulo, classe) {
  const x = CENTRO + distancia * Math.cos(angulo);
  const y = CENTRO + distancia * Math.sin(angulo);
  return el(
    'text',
    {
      x: Math.max(12, Math.min(LADO - 12, x)),
      y: Math.max(72, Math.min(LADO - 26, y + 4)),
      class: classe,
      'text-anchor': 'middle',
    },
    texto,
  );
}

/** Rótulo junto a um vetor, deslocado e mantido dentro da moldura. */
function rotuloJunto(texto, x, y, deslocamentoY) {
  const ancora = x > CENTRO ? 'start' : 'end';
  return el(
    'text',
    {
      x: Math.max(14, Math.min(LADO - 14, x + (ancora === 'start' ? 6 : -6))),
      y: Math.max(72, Math.min(LADO - 26, y + deslocamentoY)),
      class: 'lupa-rotulo',
      'text-anchor': ancora,
    },
    texto,
  );
}

function seta(x1, y1, x2, y2, classe) {
  const g = el('g', {});
  g.append(el('line', { x1, y1, x2, y2, class: classe }));
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const t = 6;
  g.append(
    el('path', {
      d:
        `M ${x2} ${y2} ` +
        `L ${x2 - t * Math.cos(ang - 0.4)} ${y2 - t * Math.sin(ang - 0.4)} ` +
        `L ${x2 - t * Math.cos(ang + 0.4)} ${y2 - t * Math.sin(ang + 0.4)} Z`,
      class: `${classe}-ponta`,
    }),
  );
  return g;
}

function arco(cx, cy, r, de, ate) {
  let delta = ate - de;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  const fim = de + delta;
  const grande = Math.abs(delta) > Math.PI ? 1 : 0;
  const sentido = delta > 0 ? 1 : 0;
  return (
    `M ${cx + r * Math.cos(de)} ${cy + r * Math.sin(de)} ` +
    `A ${r} ${r} 0 ${grande} ${sentido} ${cx + r * Math.cos(fim)} ${cy + r * Math.sin(fim)}`
  );
}

function el(tag, atributos, texto) {
  const node = document.createElementNS(NS, tag);
  for (const [chave, valor] of Object.entries(atributos)) {
    node.setAttribute(chave, String(valor));
  }
  if (texto !== undefined) preencherTextoSvg(node, texto);
  return node;
}

/** Converte as classes em atributos de estilo, para o SVG exportado ser autônomo. */
function aplicarEstilosInline(raiz) {
  const estilos = {
    'lupa-moldura': 'fill:#ffffff;stroke:#dfe4ee',
    'lupa-parametrico': 'fill:none;stroke:#56607a;stroke-dasharray:4 3',
    'lupa-circulo': 'fill:rgba(42,120,214,.14);stroke:#2a78d6;stroke-width:1.5',
    'lupa-elipse': 'fill:rgba(227,73,72,.16);stroke:#e34948;stroke-width:1.5',
    'lupa-eixo': 'stroke:#3d4864;stroke-width:1.5',
    'lupa-eixo-ponta': 'fill:#3d4864',
    'lupa-semieixo-a': 'stroke:#e34948;stroke-width:2',
    'lupa-semieixo-b': 'stroke:#eb6834;stroke-width:2',
    'lupa-arco': 'fill:none;stroke:#1baf7a;stroke-width:2',
    'lupa-angulo-reto': 'fill:none;stroke:#56607a',
    'lupa-titulo': 'font:700 15px Arimo,Arial,sans-serif;fill:#1f3864',
    'lupa-subtitulo': 'font:12px Arimo,Arial,sans-serif;fill:#3d4864',
    'lupa-rotulo': 'font:11px Arimo,Arial,sans-serif;fill:#3d4864',
    'lupa-rotulo-a': 'font:600 11px Arimo,Arial,sans-serif;fill:#e34948',
    'lupa-rotulo-b': 'font:600 11px Arimo,Arial,sans-serif;fill:#eb6834',
    'lupa-nota': 'font:12px Arimo,Arial,sans-serif;fill:#3d4864',
    'lupa-aviso': 'font:14px Arimo,Arial,sans-serif;fill:#3d4864',
  };
  for (const [classe, estilo] of Object.entries(estilos)) {
    for (const node of raiz.querySelectorAll(`.${classe}`)) node.setAttribute('style', estilo);
  }
}
