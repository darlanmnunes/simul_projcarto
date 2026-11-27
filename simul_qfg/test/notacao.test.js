import test from 'node:test';
import assert from 'node:assert/strict';
import { METRICAS, METRICAS_ANTIGAS } from '../src/math/gauss.js';
import { PROJECOES } from '../src/math/projections.js';
import { PASSOS } from '../src/content/steps.js';
import { EXERCICIOS } from '../src/content/exercises.js';
import { CORRESPONDENCIA } from '../src/content/notacao.js';
import { htmlComIndices } from '../src/ui/simbolos.js';

/** Todos os textos que o aluno lê, sem as tags HTML/MathML. */
function textosDaInterface() {
  const textos = [];
  for (const p of PASSOS) textos.push([p.id, p.titulo], [p.id, p.texto]);
  for (const ex of EXERCICIOS) {
    for (const campo of ['pergunta', 'dica', 'explicacao']) textos.push([ex.id, ex[campo]]);
    for (const opcao of ex.opcoes || []) textos.push([ex.id, opcao]);
  }
  for (const d of PROJECOES) textos.push([d.id, d.nota]);
  return textos.map(([id, t]) => [id, t.replace(/<[^>]+>/g, ' ')]);
}

test('os índices "_" viram subscrito sem quebrar nomes com sublinhado', () => {
  assert.equal(htmlComIndices('m_φ = m_λ'), 'm<sub>φ</sub> = m<sub>λ</sub>');
  assert.equal(htmlComIndices('φ_A, R_A'), 'φ<sub>A</sub>, R<sub>A</sub>');
  assert.equal(htmlComIndices('R_{MC}'), 'R<sub>MC</sub>');
  assert.equal(htmlComIndices('meridional_scale'), 'meridional_scale');
});

test('os textos usam a notação da disciplina, não a de Snyder e do PROJ', () => {
  const proibidos = [
    [/[EFG]′/, 'QFG da SP com apóstrofo (agora E, F, G)'],
    [/ω/, 'ω como deformação angular (agora ϖ)'],
    [/(?<![\p{L}\d_₀])[hkp](?![\p{L}\d_₀])/u, 'h, k ou p como fator de escala ou de área'],
    [/[χβ]\(φ\)|R_q|\be²/, 'latitudes auxiliares ou excentricidade de Snyder'],
  ];
  for (const [id, texto] of textosDaInterface()) {
    for (const [padrao, motivo] of proibidos) {
      assert.ok(!padrao.test(texto), `${id}: ${motivo} em "${texto.match(padrao)?.input.slice(Math.max(0, texto.search(padrao) - 30), texto.search(padrao) + 30).trim()}"`);
    }
  }
});

test('a tabela de correspondência cobre todas as métricas do simulador', () => {
  const daDisciplina = CORRESPONDENCIA.map((l) => l.disciplina).join(' | ');
  for (const m of Object.values(METRICAS)) {
    assert.ok(daDisciplina.includes(m.simbolo), `${m.id}: ${m.simbolo} ausente da tabela`);
  }
  for (const l of CORRESPONDENCIA) {
    for (const campo of ['grandeza', 'disciplina', 'snyderProj', 'anterior']) {
      assert.ok(l[campo] && l[campo].trim(), `linha incompleta: ${JSON.stringify(l)}`);
    }
  }
});

test('links antigos (h, k, p, omega) continuam apontando para métricas existentes', () => {
  for (const [antiga, nova] of Object.entries(METRICAS_ANTIGAS)) {
    assert.ok(METRICAS[nova], `${antiga} → ${nova} não existe`);
  }
});
