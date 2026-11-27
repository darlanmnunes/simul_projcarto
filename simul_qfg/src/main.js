/**
 * Ponto de entrada: liga os controles, o estado e as visualizações.
 *
 * O ciclo é sempre o mesmo — o estado muda, a projeção é instanciada, o ponto é
 * analisado uma única vez e o resultado é distribuído para todas as views.
 */

import { DEG, RAD, SUPERFICIES, criarSuperficie } from './math/ellipsoid.js';
import {
  PROJECOES,
  PROJECOES_POR_ID,
  criarProjecao,
  normalizarLongitude,
} from './math/projections.js';
import { analisarPonto, METRICAS } from './math/gauss.js';
import { gms } from './math/format.js';
import { assinar, atualizar, lerHash, obter } from './state.js';
import { criarMapa } from './ui/mapView.js';
import { criarLupa } from './ui/lupaView.js';
import { criarPainelQFG } from './ui/panelQFG.js';
import { criarPropriedades } from './ui/propertiesView.js';
import { criarEgregium } from './ui/egregium.js';
import { criarRoteiro } from './ui/guide.js';
import { criarExportador } from './ui/exporter.js';
import { htmlComIndices } from './ui/simbolos.js';
import { CORRESPONDENCIA } from './content/notacao.js';

const $ = (selector) => document.querySelector(selector);

let contextoAtual = null;

/* --------------------------------------------------------- controles */

function montarSeletores() {
  const seletorSup = $('#superficie');
  seletorSup.innerHTML = Object.values(SUPERFICIES)
    .map((s) => `<option value="${s.id}">${s.nome}</option>`)
    .join('');
  seletorSup.addEventListener('change', () => atualizar({ superficie: seletorSup.value }));

  const seletorProj = $('#projecao');
  const porClasse = new Map();
  for (const def of PROJECOES) {
    if (!porClasse.has(def.classe)) porClasse.set(def.classe, []);
    porClasse.get(def.classe).push(def);
  }
  seletorProj.innerHTML = [...porClasse]
    .map(
      ([classe, defs]) =>
        `<optgroup label="${classe}">${defs
          .map((d) => `<option value="${d.id}">${d.nome} - ${d.propriedade}</option>`)
          .join('')}</optgroup>`,
    )
    .join('');
  seletorProj.addEventListener('change', () => atualizar({ projecao: seletorProj.value }));

  const seletorMetrica = $('#metrica');
  seletorMetrica.innerHTML = Object.values(METRICAS)
    .map((m) => `<option value="${m.id}">${m.rotulo}</option>`)
    .join('');
  seletorMetrica.addEventListener('change', () =>
    atualizar({ metrica: seletorMetrica.value, mostrarCampo: true }),
  );

  $('#mostrar-campo').addEventListener('change', (ev) =>
    atualizar({ mostrarCampo: ev.target.checked }),
  );
  $('#mostrar-tissot').addEventListener('change', (ev) =>
    atualizar({ mostrarTissot: ev.target.checked }),
  );
  $('#mostrar-costas').addEventListener('change', (ev) =>
    atualizar({ mostrarCostas: ev.target.checked }),
  );
  $('#passo-tissot').addEventListener('input', (ev) =>
    atualizar({ passoTissot: Number(ev.target.value) }),
  );

  $('#lat').addEventListener('input', (ev) => atualizar({ lat: Number(ev.target.value) }));
  $('#lon').addEventListener('input', (ev) => atualizar({ lon: Number(ev.target.value) }));
  $('#lat-num').addEventListener('change', (ev) => atualizar({ lat: Number(ev.target.value) }));
  $('#lon-num').addEventListener('change', (ev) => atualizar({ lon: Number(ev.target.value) }));

  $('#tema').addEventListener('click', alternarTema);
}

/** Controles específicos da projeção corrente (λ₀, paralelos-padrão, k₀...). */
function montarParametros(estado) {
  const alvo = $('#parametros');
  const def = PROJECOES_POR_ID[estado.projecao];
  const assinatura = def.params.map((p) => p.id).join(',') + estado.projecao;
  if (alvo.dataset.assinatura !== assinatura) {
    alvo.dataset.assinatura = assinatura;
    alvo.innerHTML = def.params
      .map(
        (par) => `
        <label class="controle">
          <span>${par.rotulo}</span>
          <input type="range" data-param="${par.id}" min="${par.min}" max="${par.max}"
                 step="${par.passo}" value="${estado.params[par.id]}">
          <output data-saida="${par.id}"></output>
        </label>`,
      )
      .join('');
    for (const entrada of alvo.querySelectorAll('[data-param]')) {
      entrada.addEventListener('input', () =>
        atualizar({ params: { [entrada.dataset.param]: Number(entrada.value) } }),
      );
    }
  }
  for (const par of def.params) {
    const entrada = alvo.querySelector(`[data-param="${par.id}"]`);
    const saida = alvo.querySelector(`[data-saida="${par.id}"]`);
    const valor = estado.params[par.id];
    if (entrada && Number(entrada.value) !== valor) entrada.value = valor;
    if (saida) saida.textContent = par.id === 'k0' ? valor.toFixed(4) : `${valor}°`;
  }
}

/* --------------------------------------------------------------- abas */

const ABAS = ['roteiro', 'mapa', 'lupa', 'propriedades', 'egregium'];

function montarAbas() {
  for (const botao of document.querySelectorAll('[role="tab"]')) {
    botao.addEventListener('click', () => atualizar({ aba: botao.dataset.aba }));
    botao.addEventListener('keydown', (ev) => {
      const indice = ABAS.indexOf(botao.dataset.aba);
      if (ev.key === 'ArrowRight') atualizar({ aba: ABAS[(indice + 1) % ABAS.length] });
      if (ev.key === 'ArrowLeft') atualizar({ aba: ABAS[(indice - 1 + ABAS.length) % ABAS.length] });
    });
  }
}

function aplicarAba(aba) {
  for (const botao of document.querySelectorAll('[role="tab"]')) {
    const ativo = botao.dataset.aba === aba;
    botao.setAttribute('aria-selected', String(ativo));
    botao.tabIndex = ativo ? 0 : -1;
  }
  for (const painel of document.querySelectorAll('[role="tabpanel"]')) {
    painel.hidden = painel.dataset.painel !== aba;
  }
  document.body.dataset.aba = aba;
}

/* ------------------------------------------------------------- tema */

function alternarTema() {
  const atual =
    document.documentElement.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const proximo = atual === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = proximo;
  try {
    localStorage.setItem('simul-qfg-tema', proximo);
  } catch {
    /* modo privado: o tema simplesmente não persiste */
  }
  $('#tema').setAttribute('aria-pressed', String(proximo === 'dark'));
  if (contextoAtual) renderizar(obter());
}

function restaurarTema() {
  try {
    const salvo = localStorage.getItem('simul-qfg-tema');
    if (salvo === 'dark' || salvo === 'light') document.documentElement.dataset.theme = salvo;
  } catch {
    /* sem armazenamento: segue a preferência do sistema */
  }
}

/* ------------------------------------------------------------ ciclo */

let views = {};

function renderizar(estado) {
  const sup = criarSuperficie(estado.superficie);
  const proj = criarProjecao(estado.projecao, sup, estado.params);
  const lam = normalizarLongitude(estado.lon * DEG, proj.lam0);
  const resultado = analisarPonto(proj, estado.lat * DEG, lam);
  contextoAtual = { estado, proj, resultado, superficie: sup };

  sincronizarControles(estado, proj, resultado);
  montarParametros(estado);
  aplicarAba(estado.aba);

  views.painel.atualizar(contextoAtual);
  views.roteiro.atualizar(contextoAtual);
  if (estado.aba === 'mapa') views.mapa.atualizar(contextoAtual);
  if (estado.aba === 'lupa') views.lupa.atualizar(contextoAtual);
  if (estado.aba === 'propriedades') views.propriedades.atualizar(contextoAtual);
  if (estado.aba === 'egregium') views.egregium.atualizar(contextoAtual);
}

function sincronizarControles(estado, proj, resultado) {
  $('#superficie').value = estado.superficie;
  $('#projecao').value = estado.projecao;
  $('#metrica').value = estado.metrica;
  $('#mostrar-campo').checked = estado.mostrarCampo;
  $('#mostrar-tissot').checked = estado.mostrarTissot;
  $('#mostrar-costas').checked = estado.mostrarCostas;
  $('#passo-tissot').value = estado.passoTissot;
  $('#passo-tissot-saida').textContent = `${estado.passoTissot}°`;
  $('#lat').value = estado.lat;
  $('#lon').value = estado.lon;
  $('#lat-num').value = estado.lat.toFixed(2);
  $('#lon-num').value = estado.lon.toFixed(2);
  $('#ponto-gms').textContent = `${gms(estado.lat * DEG, true)} | ${gms(estado.lon * DEG, false)}`;

  const nota = $('#nota-projecao');
  nota.innerHTML = `<strong>${proj.def.nome}</strong>: ${proj.def.classe.toLowerCase()}, ${proj.def.propriedade}. ${htmlComIndices(proj.def.nota)}`;

  const avisoEsferico = $('#aviso-esferico');
  avisoEsferico.hidden = !proj.modoEsferico;

  const resumo = $('#resumo-rapido');
  if (resultado && resultado.valido) {
    resumo.innerHTML = [
      ['m<sub>φ</sub>', resultado.mPhi.toFixed(5)],
      ['m<sub>λ</sub>', resultado.mLambda.toFixed(5)],
      ['θ′', `${(resultado.theta * RAD).toFixed(3)}°`],
      ['ϖ', `${(resultado.varpi * RAD).toFixed(3)}°`],
      ['σ', resultado.sigma.toFixed(5)],
    ]
      .map(([rotulo, valor]) => `<span><b>${rotulo}</b>${valor}</span>`)
      .join('');
  } else {
    resumo.innerHTML = '<span class="resumo-invalido">ponto fora do domínio da projeção</span>';
  }
}

/* ----------------------------------------------------------- notação */

function montarNotacao() {
  const tabela = $('#notacao-tabela');
  if (!tabela) return;
  // nomes das saídas do pyproj entre parênteses, em fonte de código
  const celula = (texto) =>
    `<td>${htmlComIndices(texto.replace(/\(([a-z_, ]+)\)/, '(<code>$1</code>)'))}</td>`;
  tabela.innerHTML =
    '<caption class="so-leitor">Correspondência entre a notação da disciplina, a de Snyder (1987) e PROJ e a da versão anterior do simulador</caption>' +
    '<thead><tr><th scope="col">Grandeza</th><th scope="col">Na disciplina (e no simulador)</th>' +
    '<th scope="col">Snyder (1987) e PROJ</th><th scope="col">Versão anterior do simulador</th></tr></thead>' +
    `<tbody>${CORRESPONDENCIA.map(
      (l) => `<tr><th scope="row">${l.grandeza}</th>${celula(l.disciplina)}${celula(l.snyderProj)}${celula(l.anterior)}</tr>`,
    ).join('')}</tbody>`;
}

/* ------------------------------------------------------------- início */

function iniciar() {
  restaurarTema();
  montarSeletores();
  montarAbas();
  montarNotacao();

  views = {
    mapa: criarMapa($('#mapa-canvas'), {
      aoEscolherPonto: (lat, lon) => atualizar({ lat, lon }),
      elementoLegenda: $('#mapa-legenda'),
      elementoDica: $('#mapa-dica'),
    }),
    lupa: criarLupa($('#lupa-area')),
    painel: criarPainelQFG($('#painel-qfg')),
    propriedades: criarPropriedades($('#propriedades-area')),
    egregium: criarEgregium($('#egregium-area')),
    roteiro: criarRoteiro($('#roteiro-area'), {
      aplicarEstado: (mudanca) => atualizar(mudanca),
      irParaAba: (aba) => atualizar({ aba }),
    }),
  };

  criarExportador($('#exportar'), {
    obterContexto: () => contextoAtual,
    mapa: views.mapa,
    lupa: views.lupa,
  });

  assinar((estado) => renderizar(estado));
  const veioDeUmLink = lerHash();
  renderizar(obter());
  // numa visita nova, o roteiro aplica a cena do seu primeiro passo; num link
  // compartilhado, a configuração do endereço é preservada
  if (!veioDeUmLink) views.roteiro.ir(obter().passoGuia);
  window.addEventListener('hashchange', () => lerHash());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciar);
} else {
  iniciar();
}
