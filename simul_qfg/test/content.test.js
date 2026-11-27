import test from 'node:test';
import assert from 'node:assert/strict';
import { DEG, criarSuperficie } from '../src/math/ellipsoid.js';
import { PROJECOES_POR_ID, criarProjecao, normalizarLongitude } from '../src/math/projections.js';
import { analisarPonto, METRICAS } from '../src/math/gauss.js';
import { PASSOS } from '../src/content/steps.js';
import { EXERCICIOS } from '../src/content/exercises.js';

/** Monta a cena descrita por um `estado` de passo ou exercício. */
function montarCena(estado) {
  const sup = criarSuperficie(estado.superficie || 'GRS80');
  const proj = criarProjecao(estado.projecao, sup, estado.params || {});
  const lam = normalizarLongitude(estado.lon * DEG, proj.lam0);
  return { proj, resultado: analisarPonto(proj, estado.lat * DEG, lam) };
}

test('todo passo do roteiro configura uma cena válida', () => {
  const abas = ['roteiro', 'mapa', 'lupa', 'propriedades', 'egregium'];
  const vistos = new Set();
  for (const passo of PASSOS) {
    assert.ok(!vistos.has(passo.id), `id repetido: ${passo.id}`);
    vistos.add(passo.id);
    assert.ok(abas.includes(passo.aba), `${passo.id}: aba desconhecida "${passo.aba}"`);
    assert.ok(passo.texto.trim().length > 200, `${passo.id}: texto curto demais`);

    const def = PROJECOES_POR_ID[passo.estado.projecao];
    assert.ok(def, `${passo.id}: projeção inexistente`);
    for (const chave of Object.keys(passo.estado.params || {})) {
      assert.ok(
        def.params.some((p) => p.id === chave),
        `${passo.id}: parâmetro "${chave}" não existe em ${def.nome}`,
      );
    }
    const { resultado } = montarCena(passo.estado);
    assert.ok(resultado.valido, `${passo.id}: o ponto configurado cai fora do domínio`);
  }
});

test('cada exercício aponta para um passo existente e está bem formado', () => {
  const ids = new Set(PASSOS.map((p) => p.id));
  const vistos = new Set();
  for (const ex of EXERCICIOS) {
    assert.ok(!vistos.has(ex.id), `id repetido: ${ex.id}`);
    vistos.add(ex.id);
    assert.ok(ids.has(ex.passo), `${ex.id}: passo "${ex.passo}" não existe`);
    assert.ok(ex.dica && ex.explicacao, `${ex.id}: falta dica ou explicação`);
    if (ex.tipo === 'escolha') {
      assert.ok(ex.opcoes.length >= 2, `${ex.id}: poucas opções`);
      assert.ok(
        Number.isInteger(ex.resposta) && ex.resposta >= 0 && ex.resposta < ex.opcoes.length,
        `${ex.id}: índice de resposta fora do intervalo`,
      );
    } else {
      assert.equal(typeof ex.resposta, 'number', `${ex.id}: resposta numérica ausente`);
      assert.ok(ex.tolerancia > 0, `${ex.id}: tolerância ausente`);
    }
  }
});

test('o gabarito dos exercícios confere com o que o simulador calcula', () => {
  const comEstado = EXERCICIOS.filter((ex) => ex.estado && ex.grandeza);
  assert.ok(comEstado.length >= 5, 'poucos exercícios verificáveis contra o motor');
  for (const ex of comEstado) {
    const { resultado } = montarCena(ex.estado);
    assert.ok(resultado.valido, `${ex.id}: a cena do exercício é inválida`);
    const calculado = METRICAS[ex.grandeza].extrair(resultado);
    assert.ok(
      Math.abs(calculado - ex.resposta) <= ex.tolerancia,
      `${ex.id}: gabarito ${ex.resposta} ≠ calculado ${calculado} (tolerância ${ex.tolerancia})`,
    );
  }
});

test('os exercícios de aritmética de Tissot estão corretos', () => {
  // a = 1,4 e b = 0,8 → σ = a·b e sen(ϖ/2) = (a−b)/(a+b)
  const a = 1.4;
  const b = 0.8;
  const varpi = (2 * Math.asin((a - b) / (a + b)) * 180) / Math.PI;
  const exOmega = EXERCICIOS.find((e) => e.id === 'ex-tissot-varpi');
  const exP = EXERCICIOS.find((e) => e.id === 'ex-tissot-sigma');
  assert.ok(Math.abs(varpi - exOmega.resposta) <= exOmega.tolerancia, `ϖ = ${varpi}`);
  assert.ok(Math.abs(a * b - exP.resposta) <= exP.tolerancia, `σ = ${a * b}`);
  // k₀ = 0,9996 → −400 ppm
  const exPpm = EXERCICIOS.find((e) => e.id === 'ex-utm-ppm');
  assert.ok(Math.abs((0.9996 - 1) * 1e6 - exPpm.resposta) <= exPpm.tolerancia);
});
