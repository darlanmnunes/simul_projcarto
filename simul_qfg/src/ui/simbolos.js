/**
 * Índices dos símbolos da disciplina na interface.
 *
 * Os textos do simulador escrevem os índices como no CSV de notação da EAM 431:
 * m_φ, m_λ, φ_A, φ_C, R_A. Este módulo troca o "_" por um subscrito de verdade,
 * em HTML (<sub>) ou em SVG (<tspan> deslocado). Só o caractere logo depois do
 * "_" vira índice; para índices mais longos, use chaves: R_{MC}. A base é
 * sempre uma letra isolada, para que nomes como meridional_scale fiquem intactos.
 */

const INDICE = /(?<![A-Za-zα-ωϖ])([A-Za-zα-ωϖ])_(\{[^}]+\}|[^\s{])/g;

/** Texto (ou HTML) com "_x" convertido em <sub>x</sub>. */
export function htmlComIndices(texto) {
  return String(texto).replace(INDICE, (_, base, indice) => `${base}<sub>${indice.replace(/[{}]/g, '')}</sub>`);
}

/**
 * Preenche um elemento <text> do SVG, pondo cada índice num <tspan> menor e
 * abaixado. Sem "_" no texto, equivale a node.textContent = texto.
 */
export function preencherTextoSvg(node, texto) {
  const s = String(texto);
  node.textContent = '';
  let ultimo = 0;
  for (const m of s.matchAll(INDICE)) {
    const inicio = m.index + m[1].length;
    node.append(s.slice(ultimo, inicio));
    const sub = document.createElementNS(node.namespaceURI, 'tspan');
    sub.setAttribute('dy', '0.3em');
    sub.setAttribute('font-size', '75%');
    sub.textContent = m[2].replace(/[{}]/g, '');
    node.append(sub);
    // devolve a linha de base ao lugar para o texto que vem depois
    const volta = document.createElementNS(node.namespaceURI, 'tspan');
    volta.setAttribute('dy', '-0.3em');
    // mesmo tamanho do índice, para que os dois "em" se anulem
    volta.setAttribute('font-size', '75%');
    volta.textContent = '​';
    node.append(volta);
    ultimo = m.index + m[0].length;
  }
  node.append(s.slice(ultimo));
}
