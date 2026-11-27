/**
 * Gráficos de perfil das deformações em função da latitude.
 *
 * São dois gráficos, nunca um só com dois eixos: m_φ, m_λ e σ são adimensionais
 * e dividem o mesmo eixo; ϖ está em graus e tem gráfico próprio. Cada série é
 * rotulada diretamente na ponta da linha, além da legenda, e há uma tabela
 * equivalente para leitura sem cor.
 */

import { htmlComIndices, preencherTextoSvg } from './simbolos.js';

const NS = 'http://www.w3.org/2000/svg';
const MARGEM = { topo: 18, direita: 62, baixo: 30, esquerda: 52 };

/**
 * Abaixo deste limiar, a variação é resíduo da derivação numérica — não
 * deformação. Traçá-la seria transformar ruído de 1e-9° em um gráfico
 * dramático de dente de serra.
 */
const PISO_RUIDO = 1e-6;

export function criarGrafico(
  container,
  { titulo, descricao, unidade = '', referencia = null, escalaLog = false },
) {
  const figura = document.createElement('figure');
  figura.className = 'grafico';
  figura.innerHTML = `
    <figcaption>
      <span class="grafico-titulo">${titulo}</span>
      <span class="grafico-descricao">${htmlComIndices(descricao)}</span>
    </figcaption>
    <div class="grafico-area"><div class="grafico-dica" hidden></div></div>
    <ul class="grafico-legenda"></ul>
    <details class="grafico-tabela">
      <summary>Ver os valores em tabela</summary>
      <div class="grafico-tabela-corpo"></div>
    </details>`;
  container.append(figura);

  const area = figura.querySelector('.grafico-area');
  const dica = figura.querySelector('.grafico-dica');
  const legenda = figura.querySelector('.grafico-legenda');
  const tabela = figura.querySelector('.grafico-tabela-corpo');
  let estadoAtual = null;

  function desenhar(series, latAtual) {
    estadoAtual = { series, latAtual };
    const largura = area.clientWidth || 560;
    const altura = 220;
    const valores = series.flatMap((s) => s.pontos.map((p) => p.valor)).filter(Number.isFinite);
    if (!valores.length) return;

    const base = referencia === null ? 0 : referencia;
    const amplitude = Math.max(...valores.map((v) => Math.abs(v - base)));
    const constante = amplitude < PISO_RUIDO;
    // m_φ, m_λ e σ são razões: dobrar e reduzir à metade são desvios de mesmo peso,
    // e só o eixo logarítmico os representa com a mesma altura. ϖ é um ângulo
    // aditivo, com zero significativo, e continua em escala linear.
    const emLog = escalaLog && !constante && valores.every((v) => v > 0);
    const paraEscala = (v) => (emLog ? Math.log(v) : v);
    const daEscala = (t) => (emLog ? Math.exp(t) : t);

    let minY;
    let maxY;
    let recorte = null;
    if (constante) {
      // curva rigorosamente constante: um quadro simbólico em torno do valor
      minY = paraEscala(base) - 1;
      maxY = paraEscala(base) + 1;
    } else {
      // Faixa robusta pelo intervalo interquartil: em projeções cônicas p
      // explode no vértice do cone, e alguns poucos pontos extremos achatariam
      // h e k contra o eixo. A curva que escapa é recortada pela moldura, com
      // aviso na legenda — nada é omitido em silêncio.
      const ordenados = valores.map(paraEscala).sort((a, b) => a - b);
      const percentil = (q) =>
        ordenados[Math.min(ordenados.length - 1, Math.floor(q * ordenados.length))];
      const q1 = percentil(0.25);
      const q3 = percentil(0.75);
      const iqr = Math.max(q3 - q1, Math.abs(paraEscala(base)) * 1e-3, 1e-6);
      minY = Math.max(ordenados[0], q1 - 3 * iqr);
      maxY = Math.min(ordenados[ordenados.length - 1], q3 + 3 * iqr);
      if (referencia !== null) {
        minY = Math.min(minY, paraEscala(referencia));
        maxY = Math.max(maxY, paraEscala(referencia));
      }
      for (const serie of series) {
        const atual = maisProximo(serie.pontos, latAtual);
        if (atual && Number.isFinite(atual.valor)) {
          minY = Math.min(minY, paraEscala(atual.valor));
          maxY = Math.max(maxY, paraEscala(atual.valor));
        }
      }
      if (maxY - minY < 1e-9) {
        minY -= 0.5;
        maxY += 0.5;
      }
      const folga = (maxY - minY) * 0.12;
      minY -= folga;
      maxY += folga;
      const extremo = Math.max(...valores);
      const menor = Math.min(...valores);
      if (paraEscala(extremo) > maxY || paraEscala(menor) < minY) {
        recorte = { menor, extremo };
      }
    }

    const paraX = (g) => MARGEM.esquerda + ((g + 90) / 180) * (largura - MARGEM.esquerda - MARGEM.direita);
    const paraY = (v) =>
      altura -
      MARGEM.baixo -
      ((paraEscala(v) - minY) / (maxY - minY)) * (altura - MARGEM.topo - MARGEM.baixo);

    const svg = el('svg', {
      viewBox: `0 0 ${largura} ${altura}`,
      class: 'grafico-svg',
      role: 'img',
      'aria-label': `${titulo}. ${descricao}`,
    });
    const idRecorte = `recorte-${Math.random().toString(36).slice(2, 9)}`;
    const defs = el('defs', {});
    const clip = el('clipPath', { id: idRecorte });
    clip.append(
      el('rect', {
        x: MARGEM.esquerda,
        y: MARGEM.topo,
        width: largura - MARGEM.esquerda - MARGEM.direita,
        height: altura - MARGEM.topo - MARGEM.baixo,
      }),
    );
    defs.append(clip);
    svg.append(defs);

    // grade e eixos
    for (const g of [-90, -60, -30, 0, 30, 60, 90]) {
      svg.append(el('line', { x1: paraX(g), y1: MARGEM.topo, x2: paraX(g), y2: altura - MARGEM.baixo, class: 'grafico-grade' }));
      svg.append(el('text', { x: paraX(g), y: altura - 10, class: 'grafico-tick', 'text-anchor': 'middle' }, `${g}°`));
    }
    for (let i = 0; i <= 4; i += 1) {
      const v = daEscala(minY + (i / 4) * (maxY - minY));
      svg.append(el('line', { x1: MARGEM.esquerda, y1: paraY(v), x2: largura - MARGEM.direita, y2: paraY(v), class: 'grafico-grade' }));
      svg.append(el('text', { x: MARGEM.esquerda - 8, y: paraY(v) + 4, class: 'grafico-tick', 'text-anchor': 'end' }, formatar(v)));
    }
    if (referencia !== null && paraEscala(referencia) >= minY && paraEscala(referencia) <= maxY) {
      svg.append(
        el('line', {
          x1: MARGEM.esquerda,
          y1: paraY(referencia),
          x2: largura - MARGEM.direita,
          y2: paraY(referencia),
          class: 'grafico-referencia',
        }),
      );
    }

    // séries
    for (const serie of series) {
      let d = '';
      let anterior = null;
      let ultimoVisivel = null;
      for (const ponto of serie.pontos) {
        if (!Number.isFinite(ponto.valor)) {
          anterior = null;
          continue;
        }
        const x = paraX(ponto.grau);
        const y = paraY(ponto.valor);
        d += `${anterior ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)} `;
        anterior = ponto;
        const escalado = paraEscala(ponto.valor);
        if (escalado >= minY && escalado <= maxY) ultimoVisivel = ponto;
      }
      svg.append(
        el('path', {
          d,
          class: 'grafico-linha',
          style: `stroke:${serie.cor}${serie.tracejado ? ';stroke-dasharray:7 5' : ''}`,
          'clip-path': `url(#${idRecorte})`,
        }),
      );
      // o rótulo direto acompanha o último ponto DENTRO do quadro: fora dele,
      // ficaria solto sobre o texto da página
      if (ultimoVisivel) {
        svg.append(
          el(
            'text',
            {
              x: Math.min(largura - 6, paraX(ultimoVisivel.grau) + 6),
              y: paraY(ultimoVisivel.valor) + 4,
              class: 'grafico-rotulo-direto',
            },
            serie.rotulo,
          ),
        );
      }
    }

    // marcador do ponto atual
    if (Number.isFinite(latAtual)) {
      svg.append(
        el('line', {
          x1: paraX(latAtual),
          y1: MARGEM.topo,
          x2: paraX(latAtual),
          y2: altura - MARGEM.baixo,
          class: 'grafico-marcador',
        }),
      );
      for (const serie of series) {
        const ponto = maisProximo(serie.pontos, latAtual);
        if (ponto && Number.isFinite(ponto.valor)) {
          svg.append(
            el('circle', {
              cx: paraX(latAtual),
              cy: paraY(ponto.valor),
              r: 4.5,
              class: 'grafico-ponto',
              style: `fill:${serie.cor}`,
            }),
          );
        }
      }
    }

    area.querySelectorAll('svg').forEach((n) => n.remove());
    area.prepend(svg);

    svg.addEventListener('mousemove', (ev) => {
      const caixa = svg.getBoundingClientRect();
      const fx = ((ev.clientX - caixa.left) / caixa.width) * largura;
      const grau = ((fx - MARGEM.esquerda) / (largura - MARGEM.esquerda - MARGEM.direita)) * 180 - 90;
      if (grau < -90 || grau > 90) {
        dica.hidden = true;
        return;
      }
      dica.hidden = false;
      dica.innerHTML =
        `<strong>φ = ${grau.toFixed(1)}°</strong>` +
        series
          .map((s) => {
            const ponto = maisProximo(s.pontos, grau);
            const v = ponto && Number.isFinite(ponto.valor) ? formatar(ponto.valor) : '—';
            return `<span><i style="background:${s.cor}"></i>${htmlComIndices(s.rotulo)} ${v}${unidade}</span>`;
          })
          .join('');
      dica.style.left = `${ev.clientX - caixa.left}px`;
    });
    svg.addEventListener('mouseleave', () => {
      dica.hidden = true;
    });

    legenda.innerHTML =
      series
          .map(
          (s) =>
            `<li><i style="background:${s.cor}${s.tracejado ? ';background-image:repeating-linear-gradient(90deg,transparent 0 2px,var(--surface-1) 2px 4px)' : ''}"></i>${htmlComIndices(s.rotulo)} - ${s.descricao || ''}</li>`,
        )
        .join('') +
      (constante
        ? `<li class="grafico-observacao">valor constante em toda a latitude: ${base.toFixed(4)}${unidade}</li>`
        : '') +
      (recorte
        ? `<li class="grafico-observacao">a curva sai do quadro nas latitudes extremas; o intervalo completo vai de ${formatar(recorte.menor)} a ${formatar(recorte.extremo)}${unidade}</li>`
        : '') +
      (emLog ? '<li class="grafico-observacao">eixo vertical em escala logarítmica</li>' : '');
    legenda.hidden = false;

    tabela.innerHTML = montarTabela(series, unidade);
  }

  function formatar(v) {
    if (Math.abs(v) >= 1000) return v.toFixed(0);
    if (Math.abs(v) >= 100) return v.toFixed(1);
    if (Math.abs(v) >= 1) return v.toFixed(3);
    if (Math.abs(v) < 1e-6) return '0';
    return v.toFixed(4);
  }

  const observador = new ResizeObserver(() => {
    if (estadoAtual) desenhar(estadoAtual.series, estadoAtual.latAtual);
  });
  observador.observe(area);

  return { desenhar };
}

function maisProximo(pontos, grau) {
  let melhor = null;
  let dist = Infinity;
  for (const ponto of pontos) {
    const d = Math.abs(ponto.grau - grau);
    if (d < dist) {
      dist = d;
      melhor = ponto;
    }
  }
  return melhor;
}

function montarTabela(series, unidade) {
  const graus = series[0].pontos.filter((p) => p.grau % 15 === 0).map((p) => p.grau);
  const cabecalho = `<tr><th scope="col">φ</th>${series.map((s) => `<th scope="col">${htmlComIndices(s.rotulo)}${unidade}</th>`).join('')}</tr>`;
  const corpo = graus
    .map((g) => {
      const celulas = series
        .map((s) => {
          const ponto = maisProximo(s.pontos, g);
          const v = ponto && Number.isFinite(ponto.valor) ? ponto.valor : NaN;
          return `<td>${Number.isFinite(v) ? v.toFixed(5) : '—'}</td>`;
        })
        .join('');
      return `<tr><th scope="row">${g}°</th>${celulas}</tr>`;
    })
    .join('');
  return `<table><thead>${cabecalho}</thead><tbody>${corpo}</tbody></table>`;
}

function el(tag, atributos, texto) {
  const node = document.createElementNS(NS, tag);
  for (const [chave, valor] of Object.entries(atributos)) node.setAttribute(chave, String(valor));
  if (texto !== undefined) preencherTextoSvg(node, texto);
  return node;
}
