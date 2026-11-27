/**
 * Exportação dos resultados: CSV da tabela de QFG, PNG do mapa, SVG da lupa e
 * permalink da configuração. Serve para o aluno levar os números e as figuras
 * para o relatório.
 */

import { RAD } from '../math/ellipsoid.js';
import { permalink } from '../state.js';

export function criarExportador(container, { obterContexto, mapa, lupa }) {
  container.innerHTML = `
    <button type="button" class="botao" data-csv>Baixar CSV dos valores</button>
    <button type="button" class="botao" data-png>Baixar o mapa (PNG)</button>
    <button type="button" class="botao" data-svg>Baixar a lupa (SVG)</button>
    <button type="button" class="botao" data-link>Copiar o link desta configuração</button>
    <span class="exportar-aviso" role="status" data-aviso></span>`;

  const aviso = container.querySelector('[data-aviso]');
  const anunciar = (mensagem) => {
    aviso.textContent = mensagem;
    setTimeout(() => {
      if (aviso.textContent === mensagem) aviso.textContent = '';
    }, 4000);
  };

  container.querySelector('[data-csv]').addEventListener('click', () => {
    const ctx = obterContexto();
    if (!ctx.resultado || !ctx.resultado.valido) {
      anunciar('Não há valores para exportar neste ponto.');
      return;
    }
    baixar(montarCSV(ctx), `qfg-${ctx.estado.projecao}.csv`, 'text/csv;charset=utf-8');
    anunciar('CSV gerado.');
  });

  container.querySelector('[data-png]').addEventListener('click', () => {
    const dados = mapa.exportarPNG();
    baixarUrl(dados, `mapa-${obterContexto().estado.projecao}.png`);
    anunciar('Imagem do mapa gerada.');
  });

  container.querySelector('[data-svg]').addEventListener('click', () => {
    const svg = lupa.exportarSVG();
    baixar(svg, `lupa-${obterContexto().estado.projecao}.svg`, 'image/svg+xml;charset=utf-8');
    anunciar('Figura da lupa gerada.');
  });

  container.querySelector('[data-link]').addEventListener('click', async () => {
    const url = permalink();
    try {
      await navigator.clipboard.writeText(url);
      anunciar('Link copiado para a área de transferência.');
    } catch {
      anunciar(url);
    }
  });
}

function montarCSV({ proj, resultado: r }) {
  const linhas = [
    ['grandeza', 'valor', 'unidade', 'observacao'],
    ['projecao', proj.def.nome, '', proj.def.propriedade],
    ['superficie', proj.superficie.nome, '', ''],
    ...Object.entries(proj.params).map(([chave, valor]) => [`parametro_${chave}`, valor, 'grau', '']),
    ['latitude', (r.phi * RAD).toFixed(8), 'grau', ''],
    ['longitude', (r.lam * RAD).toFixed(8), 'grau', ''],
    ['M', r.superficie.M.toFixed(4), 'm', 'raio de curvatura da secao meridiana'],
    ['N', r.superficie.N.toFixed(4), 'm', 'raio de curvatura do primeiro vertical'],
    ['e_SR', r.superficie.e.toExponential(10), 'm2', 'QFG na superficie de referencia: e = M^2'],
    ['f_SR', '0', 'm2', 'meridiano e paralelo ortogonais'],
    ['g_SR', r.superficie.g.toExponential(10), 'm2', 'g = N^2 cos^2(phi)'],
    ['eg_menos_f2_SR', r.superficie.disc.toExponential(10), 'm4', ''],
    ['E_SP', r.plano.E.toExponential(10), 'm2', 'QFG na superficie de projecao'],
    ['F_SP', r.plano.F.toExponential(10), 'm2', ''],
    ['G_SP', r.plano.G.toExponential(10), 'm2', ''],
    ['EG_menos_F2_SP', r.plano.disc.toExponential(10), 'm4', ''],
    ['m_phi', r.mPhi.toFixed(10), '', 'fator de escala no meridiano (h em Snyder e no PROJ)'],
    ['m_lambda', r.mLambda.toFixed(10), '', 'fator de escala no paralelo (k em Snyder e no PROJ)'],
    ['theta_linha', (r.theta * RAD).toFixed(8), 'grau', 'angulo entre as imagens do meridiano e do paralelo'],
    ['a', r.a.toFixed(10), '', 'semieixo maior de Tissot'],
    ['b', r.b.toFixed(10), '', 'semieixo menor de Tissot'],
    ['varpi', (r.varpi * RAD).toFixed(8), 'grau', 'deformacao angular maxima (omega em Snyder e no PROJ)'],
    ['sigma', r.sigma.toFixed(10), '', 'fator de area (s em Snyder e no PROJ)'],
    ['m_phi_ppm', ((r.mPhi - 1) * 1e6).toFixed(2), 'ppm', ''],
    ['m_lambda_ppm', ((r.mLambda - 1) * 1e6).toFixed(2), 'ppm', ''],
    ['curvatura_gaussiana', r.curvaturaGaussiana.toExponential(10), 'm-2', 'K = 1/(MN)'],
    ['permalink', permalink(), '', ''],
  ];
  return linhas.map((linha) => linha.map(escaparCSV).join(',')).join('\n');
}

function escaparCSV(valor) {
  const texto = String(valor);
  return /[",\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

function baixar(conteudo, nome, tipo) {
  baixarUrl(URL.createObjectURL(new Blob([conteudo], { type: tipo })), nome, true);
}

function baixarUrl(url, nome, revogar = false) {
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  if (revogar) setTimeout(() => URL.revokeObjectURL(url), 1000);
}
