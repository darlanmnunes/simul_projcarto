/**
 * Roteiro guiado e exercícios.
 *
 * Cada passo aplica sozinho a configuração de que precisa, de modo que o texto
 * e a visualização nunca fiquem fora de sintonia. Os exercícios são corrigidos
 * no próprio navegador, com tolerância numérica declarada.
 */

import { PASSOS } from '../content/steps.js';
import { EXERCICIOS_POR_PASSO } from '../content/exercises.js';
import { htmlComIndices } from './simbolos.js';

export function criarRoteiro(container, { aplicarEstado, irParaAba }) {
  const respostas = new Map();

  container.innerHTML = `
    <nav class="roteiro-trilha" aria-label="Passos do roteiro">
      <ol data-trilha></ol>
    </nav>
    <article class="roteiro-passo">
      <header>
        <p class="roteiro-contador" data-contador></p>
        <h2 data-titulo></h2>
      </header>
      <div class="roteiro-texto" data-texto></div>
      <div class="roteiro-exercicios" data-exercicios></div>
      <nav class="roteiro-navegacao">
        <button type="button" class="botao" data-anterior>← Passo anterior</button>
        <div class="roteiro-navegacao-fim">
          <button type="button" class="botao" data-abrir-aba hidden></button>
          <button type="button" class="botao botao-principal" data-proximo>Próximo passo →</button>
        </div>
      </nav>
    </article>`;

  const trilha = container.querySelector('[data-trilha]');
  const contador = container.querySelector('[data-contador]');
  const titulo = container.querySelector('[data-titulo]');
  const texto = container.querySelector('[data-texto]');
  const areaExercicios = container.querySelector('[data-exercicios]');
  const btnAnterior = container.querySelector('[data-anterior]');
  const btnProximo = container.querySelector('[data-proximo]');
  const btnAbrirAba = container.querySelector('[data-abrir-aba]');

  trilha.innerHTML = PASSOS.map(
    (passo, i) =>
      `<li><button type="button" data-passo="${i}"><span>${i + 1}</span>${htmlComIndices(passo.titulo)}</button></li>`,
  ).join('');
  trilha.addEventListener('click', (ev) => {
    const botao = ev.target.closest('[data-passo]');
    if (botao) ir(Number(botao.dataset.passo));
  });

  btnAnterior.addEventListener('click', () => ir(indiceAtual - 1));
  btnProximo.addEventListener('click', () => ir(indiceAtual + 1));
  btnAbrirAba.addEventListener('click', () => {
    const passo = PASSOS[indiceAtual];
    if (passo.aba && passo.aba !== 'roteiro') irParaAba(passo.aba);
  });

  let indiceAtual = 0;

  function ir(indice) {
    const limitado = Math.max(0, Math.min(PASSOS.length - 1, indice));
    const passo = PASSOS[limitado];
    aplicarEstado({ ...passo.estado, passoGuia: limitado });
  }

  /** Rótulo da aba tal como aparece na barra de abas, sem repeti-lo aqui. */
  function nomeDaAba(aba) {
    const botao = document.querySelector(`[role="tab"][data-aba="${aba}"]`);
    return botao ? botao.textContent.trim() : aba;
  }

  function renderizar(indice) {
    indiceAtual = indice;
    const passo = PASSOS[indice];
    contador.textContent = `Passo ${indice + 1} de ${PASSOS.length}`;
    titulo.innerHTML = htmlComIndices(passo.titulo);
    texto.innerHTML = htmlComIndices(passo.texto);
    btnAnterior.disabled = indice === 0;
    btnProximo.disabled = indice === PASSOS.length - 1;
    // a cena do passo já foi aplicada; a troca de aba fica a cargo do aluno,
    // para que o texto do roteiro não desapareça a cada avanço
    const temAba = Boolean(passo.aba) && passo.aba !== 'roteiro';
    btnAbrirAba.hidden = !temAba;
    if (temAba) btnAbrirAba.textContent = `Ver em ${nomeDaAba(passo.aba)} →`;
    for (const botao of trilha.querySelectorAll('[data-passo]')) {
      const ativo = Number(botao.dataset.passo) === indice;
      botao.setAttribute('aria-current', ativo ? 'step' : 'false');
      botao.classList.toggle('ativo', ativo);
    }
    renderizarExercicios(passo);
  }

  function renderizarExercicios(passo) {
    const lista = EXERCICIOS_POR_PASSO[passo.id] || [];
    if (!lista.length) {
      areaExercicios.innerHTML = '';
      return;
    }
    areaExercicios.innerHTML = `
      <h3 class="exercicios-titulo">Verifique se entendeu</h3>
      ${lista.map(montarExercicio).join('')}`;

    for (const forma of areaExercicios.querySelectorAll('form[data-exercicio]')) {
      const exercicio = lista.find((e) => e.id === forma.dataset.exercicio);
      const anterior = respostas.get(exercicio.id);
      if (anterior) mostrarResultado(forma, exercicio, anterior.valor, anterior.acertou);

      forma.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const valor =
          exercicio.tipo === 'numerico'
            ? forma.querySelector('input[type="text"]').value
            : forma.querySelector('input[type="radio"]:checked')?.value;
        if (valor === undefined || valor === null || valor === '') return;
        const acertou = conferir(exercicio, valor);
        respostas.set(exercicio.id, { valor, acertou });
        mostrarResultado(forma, exercicio, valor, acertou);
      });

      const botaoConfig = forma.querySelector('[data-configurar]');
      if (botaoConfig) {
        botaoConfig.addEventListener('click', () => {
          aplicarEstado(exercicio.estado);
        });
      }
      const botaoDica = forma.querySelector('[data-dica]');
      if (botaoDica) {
        botaoDica.addEventListener('click', () => {
          forma.querySelector('.exercicio-dica').hidden = false;
          botaoDica.hidden = true;
        });
      }
    }
  }

  function montarExercicio(ex) {
    const entrada =
      ex.tipo === 'numerico'
        ? `<label class="exercicio-campo">
             <span class="so-leitor">Sua resposta</span>
             <input type="text" inputmode="decimal" autocomplete="off" placeholder="valor numérico">
           </label>`
        : `<div class="exercicio-opcoes" role="radiogroup">
             ${ex.opcoes
               .map(
                 (opcao, i) => `<label><input type="radio" name="${ex.id}" value="${i}"> <span>${htmlComIndices(opcao)}</span></label>`,
               )
               .join('')}
           </div>`;
    return `
      <form class="exercicio" data-exercicio="${ex.id}">
        <p class="exercicio-pergunta">${htmlComIndices(ex.pergunta)}</p>
        ${entrada}
        <div class="exercicio-acoes">
          <button type="submit" class="botao botao-principal">Conferir</button>
          ${ex.estado ? '<button type="button" class="botao" data-configurar>Configurar o simulador</button>' : ''}
          <button type="button" class="botao botao-discreto" data-dica>Ver dica</button>
        </div>
        <p class="exercicio-dica" hidden>${htmlComIndices(ex.dica)}</p>
        <p class="exercicio-resultado" hidden></p>
      </form>`;
  }

  function conferir(ex, valor) {
    if (ex.tipo === 'numerico') {
      const n = Number(String(valor).replace(',', '.').replace(/\s|%/g, ''));
      return Number.isFinite(n) && Math.abs(n - ex.resposta) <= ex.tolerancia;
    }
    return Number(valor) === ex.resposta;
  }

  function mostrarResultado(forma, ex, valor, acertou) {
    const alvo = forma.querySelector('.exercicio-resultado');
    alvo.hidden = false;
    alvo.className = `exercicio-resultado ${acertou ? 'certo' : 'errado'}`;
    alvo.innerHTML = acertou
      ? `<strong>Correto.</strong> ${htmlComIndices(ex.explicacao)}`
      : `<strong>Ainda não.</strong> ${
          ex.tipo === 'numerico'
            ? `Tente de novo: a tolerância aceita é de ±${ex.tolerancia}.`
            : 'Reveja o texto do passo e tente outra alternativa.'
        }`;
    if (ex.tipo === 'numerico') {
      const campo = forma.querySelector('input[type="text"]');
      if (campo && campo.value === '') campo.value = valor;
    } else {
      const marcado = forma.querySelector(`input[value="${valor}"]`);
      if (marcado) marcado.checked = true;
    }
  }

  return {
    atualizar({ estado }) {
      if (estado.passoGuia !== indiceAtual || !titulo.textContent) {
        renderizar(estado.passoGuia);
      }
    },
    ir,
  };
}
