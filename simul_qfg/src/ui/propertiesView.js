/**
 * Semáforo das propriedades especiais e gráficos de perfil.
 *
 * A verificação é feita duas vezes: no ponto selecionado e sobre uma amostra de
 * todo o domínio. A diferença entre as duas é a lição: uma projeção pode ter
 * m_φ = m_λ num ponto isolado sem ser conforme; conformidade é uma condição
 * satisfeita em TODOS os pontos.
 */

import { perfilPorLatitude } from '../math/gauss.js';
import { avaliarPropriedades, classificarGlobal } from '../math/properties.js';
import { criarGrafico } from './charts.js';
import { htmlComIndices } from './simbolos.js';

const CONDICOES = [
  {
    id: 'conforme',
    nome: 'Conforme',
    condicao: 'F = 0 e E/e = G/g',
    consequencia: 'm_φ = m_λ; a = b; ϖ = 0; a indicatriz de Tissot é um círculo',
    significado: 'ângulos e formas locais preservados; áreas, não.',
  },
  {
    id: 'equivalente',
    nome: 'Equivalente',
    condicao: '√(EG − F²) = √(eg − f²)',
    consequencia: 'σ = 1; a·b = 1; a indicatriz muda de forma, nunca de área',
    significado: 'áreas preservadas; ângulos, não.',
  },
  {
    id: 'equidistante',
    nome: 'Equidistante',
    condicao: 'b ≤ 1 ≤ a (existe direção com escala unitária)',
    consequencia: 'm_φ = 1, ou m_λ = 1, ou escala radial 1, conforme a construção',
    significado: 'distâncias preservadas apenas em direções particulares.',
  },
];

export function criarPropriedades(container) {
  container.innerHTML = `
    <div class="semaforo" data-semaforo></div>
    <p class="prop-nota" data-nota></p>
    <div class="graficos" data-graficos></div>`;

  const areaGraficos = container.querySelector('[data-graficos]');
  const grafEscalas = criarGrafico(areaGraficos, {
    titulo: 'Fatores de escala ao longo do meridiano selecionado',
    descricao:
      'm_φ (meridiano), m_λ (paralelo) e σ (área) em função da latitude. A linha tracejada marca a ' +
      'escala verdadeira, igual a 1; o eixo é logarítmico porque dobrar e reduzir à metade são ' +
      'desvios de mesmo peso.',
    referencia: 1,
    escalaLog: true,
  });
  const grafVarpi = criarGrafico(areaGraficos, {
    titulo: 'Deformação angular máxima',
    descricao: 'ϖ em graus: quanto um ângulo medido no mapa pode diferir do ângulo real. Vale 0 nas projeções conformes.',
    unidade: '°',
    referencia: 0,
  });

  function atualizar({ proj, resultado, estado }) {
    const cores = coresSeries();
    const noPonto = avaliarPropriedades(resultado);
    const global = classificarGlobal(proj, { passoGraus: 10, latMax: 70 });

    container.querySelector('[data-semaforo]').innerHTML = CONDICOES.map((c) => {
      const g = global[c.id];
      const local = noPonto ? noPonto[c.id] : null;
      const estadoClasse = g.atende ? 'atende' : 'nao-atende';
      const direcao = c.id === 'equidistante' && g.direcao ? ` <em>(${g.direcao})</em>` : '';
      return `
        <article class="semaforo-item ${estadoClasse}">
          <header>
            <span class="semaforo-marca" aria-hidden="true">${g.atende ? '✓' : '✕'}</span>
            <h3>${c.nome}</h3>
            <span class="semaforo-veredito">${g.atende ? 'a projeção atende' : 'não atende'}${direcao}</span>
          </header>
          <p class="semaforo-condicao"><strong>Condição:</strong> ${c.condicao}</p>
          <p class="semaforo-consequencia">${htmlComIndices(c.consequencia)}</p>
          <p class="semaforo-significado">${c.significado}</p>
          <dl class="semaforo-residuos">
            <div><dt>pior resíduo no domínio</dt><dd>${formatarResiduo(g.residuo)}</dd></div>
            <div><dt>no ponto selecionado</dt><dd>${local ? formatarResiduo(local.residuo) : '—'}</dd></div>
          </dl>
          ${local ? `<p class="semaforo-detalhe">${htmlComIndices(local.detalhe)}</p>` : ''}
        </article>`;
    }).join('');

    container.querySelector('[data-nota]').innerHTML =
      `Amostragem de ${global.amostras} pontos do domínio de <strong>${proj.def.nome}</strong>. ` +
      'Um resíduo abaixo de 10⁻⁶ é considerado nulo: o que sobra é apenas ruído da derivação numérica.';

    const lam = resultado && resultado.valido ? resultado.lam : proj.lam0;
    grafEscalas.desenhar(
      [
        {
          id: 'mPhi',
          rotulo: 'm_φ',
          descricao: 'fator de escala ao longo do meridiano',
          cor: cores[0],
          pontos: perfilPorLatitude(proj, 'mPhi', lam, { passoGraus: 1 }).pontos,
        },
        {
          // tracejada: nas projeções conformes m_φ e m_λ coincidem exatamente, e
          // uma linha cheia sobre a outra esconderia m_φ por completo
          id: 'mLambda',
          rotulo: 'm_λ',
          descricao: 'fator de escala ao longo do paralelo',
          cor: cores[1],
          tracejado: true,
          pontos: perfilPorLatitude(proj, 'mLambda', lam, { passoGraus: 1 }).pontos,
        },
        {
          id: 'sigma',
          rotulo: 'σ',
          descricao: 'fator de área',
          cor: cores[2],
          pontos: perfilPorLatitude(proj, 'sigma', lam, { passoGraus: 1 }).pontos,
        },
      ],
      estado.lat,
    );

    grafVarpi.desenhar(
      [
        {
          id: 'varpi',
          rotulo: 'ϖ',
          descricao: 'deformação angular máxima',
          cor: cores[0],
          pontos: perfilPorLatitude(proj, 'varpi', lam, { passoGraus: 1 }).pontos,
        },
      ],
      estado.lat,
    );
  }

  return { atualizar };
}

function formatarResiduo(v) {
  if (!Number.isFinite(v)) return '—';
  if (v < 1e-9) return '0';
  if (v < 1e-3) return v.toExponential(2);
  return v.toFixed(5);
}

function coresSeries() {
  const estilo = getComputedStyle(document.documentElement);
  return ['--serie-1', '--serie-2', '--serie-3'].map((nome) =>
    (estilo.getPropertyValue(nome) || '#2a78d6').trim(),
  );
}
