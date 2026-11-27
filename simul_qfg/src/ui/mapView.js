/**
 * Mapa-múndi interativo em canvas.
 *
 * Desenha a folha do mapa, o graticulado, os contornos costeiros, o campo de
 * deformação e as indicatrizes de Tissot na projeção corrente. Clicar no mapa
 * escolhe o ponto de análise — a inversão da projeção é feita numericamente,
 * por Newton, usando o mesmo jacobiano que alimenta as QFG.
 */

import { DEG, RAD } from '../math/ellipsoid.js';
import { amostrarCampo, analisarPonto, METRICAS } from '../math/gauss.js';
import { deltaLongitude } from '../math/projections.js';
import { jacobianoNumerico } from '../math/deriv.js';
import { htmlComIndices } from './simbolos.js';

// Recorte em latitude do desenho. Fica meio grau dentro do limite de domínio
// da Mercator (85°) para que a última faixa de células do campo e o contorno da
// folha não sejam descartados por estarem exatamente sobre a borda.
const LAT_LIMITE = 84.5;
const PASSO_CAMPO = 5;

export function criarMapa(canvas, { aoEscolherPonto, elementoLegenda, elementoDica }) {
  const ctx2d = canvas.getContext('2d');
  let cena = null;
  let contexto = null;
  let costas = null;
  let campoCache = null;

  carregarCostas().then((dados) => {
    costas = dados;
    if (contexto) desenhar();
  });

  canvas.addEventListener('click', (ev) => {
    const alvo = pontoDoEvento(ev);
    if (alvo) aoEscolherPonto(alvo.phi * RAD, alvo.lam * RAD);
  });
  canvas.addEventListener('mousemove', (ev) => {
    if (!elementoDica) return;
    const alvo = pontoDoEvento(ev);
    if (!alvo) {
      elementoDica.hidden = true;
      return;
    }
    mostrarDica(ev, alvo);
  });
  canvas.addEventListener('mouseleave', () => {
    if (elementoDica) elementoDica.hidden = true;
  });
  canvas.addEventListener('keydown', (ev) => {
    const passo = ev.shiftKey ? 5 : 1;
    const mapa = {
      ArrowUp: [passo, 0],
      ArrowDown: [-passo, 0],
      ArrowLeft: [0, -passo],
      ArrowRight: [0, passo],
    };
    const delta = mapa[ev.key];
    if (!delta || !contexto) return;
    ev.preventDefault();
    aoEscolherPonto(
      contexto.estado.lat + delta[0],
      contexto.estado.lon + delta[1],
    );
  });

  const observador = new ResizeObserver(() => {
    if (contexto) {
      cena = null;
      desenhar();
    }
  });
  observador.observe(canvas.parentElement || canvas);

  function pontoDoEvento(ev) {
    if (!cena) return null;
    const caixa = canvas.getBoundingClientRect();
    const px = ev.clientX - caixa.left;
    const py = ev.clientY - caixa.top;
    return inverter(contexto.proj, cena, px, py);
  }

  function mostrarDica(ev, alvo) {
    const r = analisarPonto(contexto.proj, alvo.phi, alvo.lam);
    const metrica = METRICAS[contexto.estado.metrica];
    const valor = r.valido ? metrica.extrair(r) : NaN;
    elementoDica.hidden = false;
    elementoDica.innerHTML = Number.isFinite(valor)
      ? `φ ${(alvo.phi * RAD).toFixed(2)}°  λ ${(alvo.lam * RAD).toFixed(2)}° | ${htmlComIndices(metrica.simbolo)} = ${valor.toFixed(4)}${metrica.unidade}`
      : `φ ${(alvo.phi * RAD).toFixed(2)}°  λ ${(alvo.lam * RAD).toFixed(2)}°`;
    const caixa = canvas.getBoundingClientRect();
    elementoDica.style.left = `${ev.clientX - caixa.left}px`;
    elementoDica.style.top = `${ev.clientY - caixa.top}px`;
  }

  function desenhar() {
    const { proj, estado, resultado } = contexto;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const larguraCss = canvas.clientWidth || 900;
    // a folha de cada projeção tem sua própria proporção — a Mercator recortada
    // em ±85° é quase quadrada, a Plate Carrée é 2:1 — e o canvas a acompanha
    if (!cena || cena.projKey !== chaveProjecao(estado)) {
      cena = montarCena(proj, estado, larguraCss, larguraCss * 0.62);
    }
    const altura = Math.round(
      larguraCss *
        Math.max(0.42, Math.min(1.05, (cena.maxY - cena.minY) / (cena.maxX - cena.minX))) +
        36,
    );
    canvas.width = Math.round(larguraCss * dpr);
    canvas.height = Math.round(altura * dpr);
    canvas.style.height = `${altura}px`;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    cena.larguraCss = larguraCss;
    cena.alturaCss = altura;
    ajustarTransformacao(cena);

    const cor = coresAtuais();
    ctx2d.clearRect(0, 0, larguraCss, altura);
    desenharFolha(ctx2d, proj, cena, cor);
    if (estado.mostrarCampo) desenharCampo(ctx2d, proj, cena, estado, cor);
    if (estado.mostrarCostas) desenharCostas(ctx2d, proj, cena, cor, estado.mostrarCampo);
    desenharGraticulado(ctx2d, proj, cena, cor);
    if (estado.mostrarTissot) desenharIndicatrizes(ctx2d, proj, cena, estado, cor);
    desenharPontoAtual(ctx2d, proj, cena, resultado, cor);
    if (elementoLegenda) atualizarLegenda(elementoLegenda, estado, campoCache, cor);
  }

  function chaveProjecao(estado) {
    return [estado.projecao, estado.superficie, JSON.stringify(estado.params)].join('|');
  }

  function montarCena(proj, estado, largura, altura) {
    const nos = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const limLam = proj.limiteLambda * RAD;
    for (let g = -LAT_LIMITE; g <= LAT_LIMITE; g += 2) {
      for (let d = -limLam; d <= limLam; d += 2) {
        const phi = g * DEG;
        const lam = proj.lam0 + d * DEG;
        if (!proj.dominio(phi, lam)) continue;
        const { x, y } = proj.forward(phi, lam);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        nos.push({ phi, lam, x, y });
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    const cena = {
      projKey: chaveProjecao(estado),
      nos,
      minX,
      maxX,
      minY,
      maxY,
      larguraCss: largura,
      alturaCss: altura,
    };
    ajustarTransformacao(cena);
    campoCache = null;
    return cena;
  }

  function ajustarTransformacao(cena) {
    const margem = 18;
    const dx = Math.max(1e-6, cena.maxX - cena.minX);
    const dy = Math.max(1e-6, cena.maxY - cena.minY);
    const escala = Math.min(
      (cena.larguraCss - 2 * margem) / dx,
      (cena.alturaCss - 2 * margem) / dy,
    );
    cena.escala = escala;
    cena.offsetX = (cena.larguraCss - dx * escala) / 2 - cena.minX * escala;
    cena.offsetY = (cena.alturaCss + dy * escala) / 2 + cena.minY * escala;
  }

  function atualizar(novoContexto) {
    const trocouProjecao = !contexto || chaveProjecao(novoContexto.estado) !== chaveProjecao(contexto.estado);
    const trocouMetrica = !contexto || novoContexto.estado.metrica !== contexto.estado.metrica;
    contexto = novoContexto;
    if (trocouProjecao) cena = null;
    if (trocouProjecao || trocouMetrica) campoCache = null;
    desenhar();
  }

  function desenharCampo(ctx, proj, cena, estado, cor) {
    if (!campoCache) {
      campoCache = amostrarCampo(proj, estado.metrica, {
        passoGraus: PASSO_CAMPO,
        latMax: LAT_LIMITE,
      });
    }
    const campo = campoCache;
    const { valores, nPhi, nLam, passo, limite, limLam, lam0 } = campo;
    const escalaCor = criarEscalaDeCor(campo.metrica, campo.min, campo.max, cor);
    for (let i = 0; i < nPhi - 1; i += 1) {
      for (let j = 0; j < nLam - 1; j += 1) {
        const vs = [
          valores[i * nLam + j],
          valores[i * nLam + j + 1],
          valores[(i + 1) * nLam + j + 1],
          valores[(i + 1) * nLam + j],
        ];
        if (vs.some((v) => !Number.isFinite(v))) continue;
        const media = (vs[0] + vs[1] + vs[2] + vs[3]) / 4;
        const cantos = [
          [-limite + i * passo, lam0 - limLam + j * passo],
          [-limite + i * passo, lam0 - limLam + (j + 1) * passo],
          [-limite + (i + 1) * passo, lam0 - limLam + (j + 1) * passo],
          [-limite + (i + 1) * passo, lam0 - limLam + j * passo],
        ];
        ctx.beginPath();
        let ok = true;
        cantos.forEach(([phi, lam], indice) => {
          if (!proj.dominio(phi, lam)) ok = false;
          const p = paraTela(proj, cena, phi, lam);
          if (!p) ok = false;
          else if (indice === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        });
        if (!ok) continue;
        ctx.closePath();
        const preenchimento = escalaCor(media);
        ctx.fillStyle = preenchimento;
        ctx.fill();
        // o traço na mesma cor fecha a costura de antisserrilhamento entre células
        ctx.strokeStyle = preenchimento;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function desenharFolha(ctx, proj, cena, cor) {
    const caminho = contornoDaFolha(proj, cena);
    if (!caminho) return;
    ctx.beginPath();
    caminho.forEach((p, i) => (i === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)));
    ctx.closePath();
    ctx.fillStyle = cor.folha;
    ctx.fill();
    ctx.strokeStyle = cor.bordaForte;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function contornoDaFolha(proj, cena) {
    const limLam = proj.limiteLambda * RAD - 1e-6;
    const pontos = [];
    const empurrar = (g, d) => {
      const phi = g * DEG;
      const lam = proj.lam0 + d * DEG;
      if (!proj.dominio(phi, lam)) return;
      const p = paraTela(proj, cena, phi, lam);
      if (p) pontos.push(p);
    };
    for (let g = -LAT_LIMITE; g <= LAT_LIMITE; g += 1) empurrar(g, -limLam);
    for (let d = -limLam; d <= limLam; d += 1) empurrar(LAT_LIMITE, d);
    for (let g = LAT_LIMITE; g >= -LAT_LIMITE; g -= 1) empurrar(g, limLam);
    for (let d = limLam; d >= -limLam; d -= 1) empurrar(-LAT_LIMITE, d);
    return pontos.length > 8 ? pontos : null;
  }

  function desenharGraticulado(ctx, proj, cena, cor) {
    const limLam = proj.limiteLambda * RAD;
    const passoLam = limLam > 60 ? 30 : 6;
    ctx.lineWidth = 1;
    ctx.strokeStyle = cor.grade;
    for (let d = -limLam; d <= limLam + 1e-9; d += passoLam) {
      tracarLinha(
        ctx,
        proj,
        cena,
        (t) => [t * DEG, proj.lam0 + d * DEG],
        -LAT_LIMITE,
        LAT_LIMITE,
        1,
      );
    }
    for (let g = -75; g <= 75; g += 15) {
      tracarLinha(
        ctx,
        proj,
        cena,
        (t) => [g * DEG, proj.lam0 + t * DEG],
        -limLam,
        limLam,
        1,
      );
    }
    // equador e meridiano central em destaque
    ctx.strokeStyle = cor.gradeForte;
    ctx.lineWidth = 1.5;
    tracarLinha(ctx, proj, cena, (t) => [0, proj.lam0 + t * DEG], -limLam, limLam, 1);
    tracarLinha(ctx, proj, cena, (t) => [t * DEG, proj.lam0], -LAT_LIMITE, LAT_LIMITE, 1);
  }

  function tracarLinha(ctx, proj, cena, gerar, de, ate, passo) {
    ctx.beginPath();
    let ativo = false;
    let anterior = null;
    for (let t = de; t <= ate + 1e-9; t += passo) {
      const [phi, lam] = gerar(t);
      if (!proj.dominio(phi, lam)) {
        ativo = false;
        anterior = null;
        continue;
      }
      const p = paraTela(proj, cena, phi, lam);
      if (!p) {
        ativo = false;
        anterior = null;
        continue;
      }
      if (anterior && Math.hypot(p.px - anterior.px, p.py - anterior.py) > cena.larguraCss / 2) {
        ativo = false;
      }
      if (!ativo) {
        ctx.moveTo(p.px, p.py);
        ativo = true;
      } else {
        ctx.lineTo(p.px, p.py);
      }
      anterior = p;
    }
    ctx.stroke();
  }

  function desenharCostas(ctx, proj, cena, cor, apenasContorno) {
    if (!costas) return;
    ctx.lineWidth = apenasContorno ? 0.8 : 0.6;
    ctx.strokeStyle = apenasContorno ? cor.costaForte : cor.costa;
    ctx.fillStyle = cor.terra;
    for (const poligono of costas.poligonos) {
      const segmentos = [];
      let atual = [];
      let anterior = null;
      for (let i = 0; i < poligono.length; i += 2) {
        const lam = proj.lam0 + deltaLongitude(poligono[i] * DEG, proj.lam0);
        const phi = Math.max(-LAT_LIMITE, Math.min(LAT_LIMITE, poligono[i + 1])) * DEG;
        if (!proj.dominio(phi, lam)) {
          if (atual.length > 2) segmentos.push(atual);
          atual = [];
          anterior = null;
          continue;
        }
        const p = paraTela(proj, cena, phi, lam);
        if (!p) continue;
        if (anterior && Math.hypot(p.px - anterior.px, p.py - anterior.py) > cena.larguraCss / 3) {
          if (atual.length > 2) segmentos.push(atual);
          atual = [];
        }
        atual.push(p);
        anterior = p;
      }
      if (atual.length > 2) segmentos.push(atual);
      for (const seg of segmentos) {
        ctx.beginPath();
        seg.forEach((p, i) => (i === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)));
        if (!apenasContorno) {
          ctx.closePath();
          ctx.fill();
        }
        ctx.stroke();
      }
    }
  }

  /**
   * Todas as indicatrizes do mapa compartilham UMA escala de desenho, calculada
   * a partir da maior delas. É o que faz os círculos da Mercator crescerem
   * visivelmente rumo aos polos, em vez de cada um ser normalizado sozinho —
   * a comparação entre pontos é justamente a lição da figura.
   */
  function desenharIndicatrizes(ctx, proj, cena, estado, cor) {
    const passo = estado.passoTissot;
    const limLam = proj.limiteLambda * RAD;
    const amostras = [];
    let maiorA = 1;
    for (let g = -75; g <= 75; g += passo) {
      for (let d = -limLam + passo / 2; d <= limLam; d += passo) {
        const phi = g * DEG;
        const lam = proj.lam0 + d * DEG;
        const r = analisarPonto(proj, phi, lam);
        if (!r.valido) continue;
        const p = paraTela(proj, cena, phi, lam);
        if (!p) continue;
        amostras.push({ p, r });
        if (r.a > maiorA) maiorA = r.a;
      }
    }
    const raioBase = Math.min(cena.larguraCss, cena.alturaCss) / 18;
    cena.fatorTissot = raioBase / maiorA;
    for (const { p, r } of amostras) {
      desenharElipse(ctx, p, r, cena.fatorTissot, cor.tissot, cor.tissotBorda);
    }
  }

  function desenharElipse(ctx, p, r, fator, preenchimento, traco) {
    ctx.save();
    ctx.translate(p.px, p.py);
    // o eixo y da tela cresce para baixo: o ângulo do plano é espelhado
    ctx.rotate(-r.anguloEixoMaiorPlano);
    ctx.beginPath();
    ctx.ellipse(0, 0, r.a * fator, r.b * fator, 0, 0, 2 * Math.PI);
    ctx.fillStyle = preenchimento;
    ctx.fill();
    ctx.strokeStyle = traco;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function desenharPontoAtual(ctx, proj, cena, resultado, cor) {
    if (!resultado || !resultado.valido) return;
    const p = paraTela(proj, cena, resultado.phi, resultado.lam);
    if (!p) return;
    // a mesma escala das demais indicatrizes, para que a comparação valha
    const fator =
      cena.fatorTissot ||
      Math.min(cena.larguraCss, cena.alturaCss) / 18 / Math.max(1, resultado.a);
    desenharElipse(ctx, p, resultado, fator, cor.tissotAtivo, cor.acento);
    ctx.beginPath();
    ctx.arc(p.px, p.py, 3.5, 0, 2 * Math.PI);
    ctx.fillStyle = cor.acento;
    ctx.fill();
    ctx.strokeStyle = cor.folha;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  return {
    atualizar,
    exportarPNG() {
      return canvas.toDataURL('image/png');
    },
  };
}

/* ------------------------------------------------------------- utilitários */

function paraTela(proj, cena, phi, lam) {
  const { x, y } = proj.forward(phi, lam);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return {
    px: cena.offsetX + x * cena.escala,
    py: cena.offsetY - y * cena.escala,
    x,
    y,
  };
}

/**
 * Inverte a projeção numericamente: acha o nó da grade mais próximo do clique
 * e refina por Newton, usando o jacobiano. Vale para qualquer projeção, mesmo
 * as que não têm fórmula inversa fechada.
 */
function inverter(proj, cena, px, py) {
  const alvoX = (px - cena.offsetX) / cena.escala;
  const alvoY = (cena.offsetY - py) / cena.escala;
  let melhor = null;
  let melhorDist = Infinity;
  for (const no of cena.nos) {
    const d = (no.x - alvoX) ** 2 + (no.y - alvoY) ** 2;
    if (d < melhorDist) {
      melhorDist = d;
      melhor = no;
    }
  }
  if (!melhor) return null;
  let phi = melhor.phi;
  let lam = melhor.lam;
  for (let i = 0; i < 12; i += 1) {
    const atual = proj.forward(phi, lam);
    const dx = alvoX - atual.x;
    const dy = alvoY - atual.y;
    if (Math.hypot(dx, dy) * cena.escala < 0.05) break;
    const j = jacobianoNumerico(proj.forward, phi, lam);
    const det = j.xPhi * j.yLam - j.xLam * j.yPhi;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) break;
    let dPhi = (dx * j.yLam - dy * j.xLam) / det;
    let dLam = (dy * j.xPhi - dx * j.yPhi) / det;
    // passo limitado: evita saltos para fora do domínio em projeções curvas
    const maximo = 10 * DEG;
    const norma = Math.hypot(dPhi, dLam);
    if (norma > maximo) {
      dPhi *= maximo / norma;
      dLam *= maximo / norma;
    }
    phi = Math.max(-89.9 * DEG, Math.min(89.9 * DEG, phi + dPhi));
    lam = Math.max(
      proj.lam0 - proj.limiteLambda,
      Math.min(proj.lam0 + proj.limiteLambda, lam + dLam),
    );
  }
  const conferir = proj.forward(phi, lam);
  const erroPx = Math.hypot(conferir.x - alvoX, conferir.y - alvoY) * cena.escala;
  if (erroPx > 12) return null; // clique fora da folha do mapa
  return { phi, lam };
}

async function carregarCostas() {
  try {
    const resposta = await fetch(new URL('../../data/land-110m.json', import.meta.url));
    if (!resposta.ok) return null;
    return await resposta.json();
  } catch {
    return null; // o mapa continua legível apenas com o graticulado
  }
}

function coresAtuais() {
  const estilo = getComputedStyle(document.documentElement);
  const ler = (nome, alternativa) => (estilo.getPropertyValue(nome) || alternativa).trim();
  return {
    folha: ler('--surface-1', '#fff'),
    terra: ler('--surface-3', '#e4e2dc'),
    costa: ler('--borda-forte', '#b9b5aa'),
    costaForte: ler('--ink-3', '#7b7972'),
    grade: ler('--borda', '#d6d3cb'),
    gradeForte: ler('--borda-forte', '#b9b5aa'),
    bordaForte: ler('--borda-forte', '#b9b5aa'),
    acento: ler('--acento', '#2a78d6'),
    tissot: 'rgb(42 120 214 / 18%)',
    tissotBorda: 'rgb(42 120 214 / 70%)',
    tissotAtivo: 'rgb(227 73 72 / 28%)',
    divFrio: ler('--div-frio', '#2a78d6'),
    divNeutro: ler('--div-neutro', '#f0efec'),
    divQuente: ler('--div-quente', '#e34948'),
    seq: [
      ler('--seq-100', '#cde2fb'),
      ler('--seq-250', '#86b6ef'),
      ler('--seq-400', '#3987e5'),
      ler('--seq-550', '#1c5cab'),
      ler('--seq-700', '#0d366b'),
    ],
  };
}

/**
 * Escala de cor do campo de deformação.
 * ϖ só cresce a partir de zero → rampa sequencial de uma única matiz.
 * m_φ, m_λ, σ e a divergem em torno de 1 → rampa divergente com cinza no meio.
 */
export function criarEscalaDeCor(metrica, min, max, cor) {
  if (!metrica.divergente) {
    // ϖ vale exatamente zero nas projeções conformes; sem este piso, o resíduo
    // da derivação numérica (~1e-9°) seria esticado até o topo da rampa e o
    // mapa mentiria, mostrando deformação onde não há nenhuma
    if (max < LIMIAR_NULO) return () => cor.seq[0];
    return (v) => interpolarRampa(cor.seq, Math.min(1, Math.max(0, v / max)));
  }
  const amplitude = Math.max(
    Math.abs(Math.log(Math.max(1e-9, min))),
    Math.abs(Math.log(Math.max(1e-9, max))),
  );
  if (amplitude < LIMIAR_NULO) return () => cor.divNeutro;
  return (v) => {
    const t = Math.max(-1, Math.min(1, Math.log(Math.max(1e-9, v)) / amplitude));
    return t < 0
      ? misturar(cor.divNeutro, cor.divFrio, -t)
      : misturar(cor.divNeutro, cor.divQuente, t);
  };
}

/** Abaixo disto, a variação é ruído de derivação numérica, não deformação. */
export const LIMIAR_NULO = 1e-6;

function interpolarRampa(rampa, t) {
  const pos = t * (rampa.length - 1);
  const i = Math.min(rampa.length - 2, Math.floor(pos));
  return misturar(rampa[i], rampa[i + 1], pos - i);
}

function misturar(corA, corB, t) {
  const a = paraRgb(corA);
  const b = paraRgb(corB);
  if (!a || !b) return corA;
  const m = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${m[0]} ${m[1]} ${m[2]})`;
}

function paraRgb(cor) {
  const hex = cor.trim();
  if (hex.startsWith('#')) {
    const c = hex.length === 4
      ? hex.slice(1).split('').map((d) => parseInt(d + d, 16))
      : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return c.every(Number.isFinite) ? c : null;
  }
  const m = hex.match(/(\d+(?:\.\d+)?)/g);
  return m && m.length >= 3 ? m.slice(0, 3).map(Number) : null;
}

function atualizarLegenda(elemento, estado, campo, cor) {
  if (!estado.mostrarCampo || !campo) {
    elemento.hidden = true;
    return;
  }
  elemento.hidden = false;
  const escala = criarEscalaDeCor(campo.metrica, campo.min, campo.max, cor);
  const uniforme = campo.max - campo.min < LIMIAR_NULO;
  if (uniforme) {
    const valor = campo.metrica.divergente ? campo.max : 0;
    elemento.innerHTML = `
      <span class="legenda-rotulo">${htmlComIndices(campo.metrica.rotulo)}</span>
      <span class="legenda-uniforme">
        constante em todo o mapa: ${valor.toFixed(6)}${campo.metrica.unidade}.
        A projeção não deforma nesta grandeza.
      </span>`;
    return;
  }
  const paradas = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    const valor = campo.min + t * (campo.max - campo.min);
    paradas.push(`${escala(valor)} ${t * 100}%`);
  }
  elemento.innerHTML = `
    <span class="legenda-rotulo">${htmlComIndices(campo.metrica.rotulo)}</span>
    <span class="legenda-barra" style="background: linear-gradient(90deg, ${paradas.join(', ')})"></span>
    <span class="legenda-extremos">
      <span>${campo.min.toFixed(3)}${campo.metrica.unidade}</span>
      <span>${campo.max.toFixed(3)}${campo.metrica.unidade}</span>
    </span>`;
}
