/**
 * Estado da aplicação: uma store observável mínima, serializada no hash da URL.
 *
 * O permalink existe por um motivo didático: o professor configura projeção,
 * superfície e ponto, copia o endereço e distribui — o aluno abre exatamente a
 * mesma cena. Os exercícios do roteiro usam o mesmo mecanismo.
 */

import { PROJECOES_POR_ID, parametrosPadrao } from './math/projections.js';
import { SUPERFICIES } from './math/ellipsoid.js';
import { METRICAS, METRICAS_ANTIGAS } from './math/gauss.js';

const PADRAO = {
  superficie: 'GRS80',
  projecao: 'mercator',
  params: parametrosPadrao('mercator'),
  lat: -15.79, // Brasília: ponto de partida familiar aos alunos
  lon: -47.88,
  aba: 'roteiro',
  metrica: 'varpi',
  mostrarCampo: false,
  mostrarTissot: true,
  mostrarCostas: true,
  passoTissot: 20,
  passoGuia: 0,
};

const ouvintes = new Set();
let estado = { ...PADRAO, params: { ...PADRAO.params } };
let silencioso = false;

export function obter() {
  return estado;
}

export function assinar(fn) {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

/**
 * Aplica uma alteração parcial. Trocar de projeção reinicia os parâmetros,
 * preservando o meridiano central quando ele existe na nova projeção.
 */
export function atualizar(mudanca, { escreverUrl = true } = {}) {
  const anterior = estado;
  let proximo = { ...estado, ...mudanca };

  if (mudanca.projecao && mudanca.projecao !== anterior.projecao) {
    const novos = parametrosPadrao(mudanca.projecao);
    if ('lon0' in novos && 'lon0' in anterior.params) novos.lon0 = anterior.params.lon0;
    proximo.params = { ...novos, ...(mudanca.params || {}) };
  } else if (mudanca.params) {
    proximo.params = { ...anterior.params, ...mudanca.params };
  }

  proximo.lat = Math.max(-89.9, Math.min(89.9, proximo.lat));
  proximo.lon = normalizarGraus(proximo.lon);

  estado = proximo;
  if (escreverUrl && !silencioso) escreverHash();
  for (const fn of ouvintes) fn(estado, anterior);
}

function normalizarGraus(g) {
  let v = g;
  while (v > 180) v -= 360;
  while (v <= -180) v += 360;
  return v;
}

/* ------------------------------------------------------------ permalink */

const CHAVES_CURTAS = {
  superficie: 's',
  projecao: 'p',
  lat: 'lat',
  lon: 'lon',
  aba: 'aba',
  metrica: 'm',
  mostrarCampo: 'campo',
  mostrarTissot: 'tissot',
  mostrarCostas: 'costas',
  passoTissot: 'grade',
  passoGuia: 'passo',
};

function escreverHash() {
  const q = new URLSearchParams();
  for (const [chave, curta] of Object.entries(CHAVES_CURTAS)) {
    const valor = estado[chave];
    if (valor === PADRAO[chave]) continue;
    q.set(curta, typeof valor === 'boolean' ? (valor ? '1' : '0') : String(valor));
  }
  const padroesDaProjecao = parametrosPadrao(estado.projecao);
  for (const [chave, valor] of Object.entries(estado.params)) {
    if (valor !== padroesDaProjecao[chave]) q.set(chave, String(valor));
  }
  const hash = q.toString();
  const url = `${location.pathname}${hash ? `#${hash}` : ''}`;
  history.replaceState(null, '', url);
}

/**
 * Lê o hash da URL. Valores inválidos são simplesmente ignorados.
 * Devolve `true` quando havia mesmo uma configuração no endereço — é o que
 * distingue uma visita compartilhada de uma visita nova.
 */
export function lerHash() {
  const bruto = location.hash.replace(/^#/, '');
  if (!bruto) return false;
  const q = new URLSearchParams(bruto);
  const mudanca = {};

  const projecao = q.get('p');
  if (projecao && PROJECOES_POR_ID[projecao]) mudanca.projecao = projecao;
  const superficie = q.get('s');
  if (superficie && SUPERFICIES[superficie]) mudanca.superficie = superficie;

  for (const [chave, curta] of Object.entries(CHAVES_CURTAS)) {
    if (['projecao', 'superficie'].includes(chave)) continue;
    const valor = q.get(curta);
    if (valor === null) continue;
    if (typeof PADRAO[chave] === 'boolean') mudanca[chave] = valor === '1';
    else if (typeof PADRAO[chave] === 'number') {
      const n = Number(valor);
      if (Number.isFinite(n)) mudanca[chave] = n;
    } else mudanca[chave] = valor;
  }

  // links antigos usam h, k, p e omega (notação de Snyder e do PROJ)
  if ('metrica' in mudanca) {
    const metrica = METRICAS_ANTIGAS[mudanca.metrica] || mudanca.metrica;
    if (METRICAS[metrica]) mudanca.metrica = metrica;
    else delete mudanca.metrica;
  }

  const def = PROJECOES_POR_ID[mudanca.projecao || estado.projecao];
  const params = { ...parametrosPadrao(def.id) };
  for (const par of def.params) {
    const n = Number(q.get(par.id));
    if (Number.isFinite(n) && q.get(par.id) !== null) {
      params[par.id] = Math.max(par.min, Math.min(par.max, n));
    }
  }
  mudanca.params = params;

  silencioso = true;
  atualizar(mudanca, { escreverUrl: false });
  silencioso = false;
  return true;
}

/** Endereço completo da configuração atual, para copiar e compartilhar. */
export function permalink() {
  return location.href;
}
