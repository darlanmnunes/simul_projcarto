/**
 * Gera `simul_qfg/data/land-110m.json` a partir do Natural Earth.
 *
 * Uso:  node tools/build-land.mjs
 *
 * Script de MANUTENÇÃO: o resultado é versionado no repositório e o site nunca
 * faz requisições de rede. Rode-o apenas para atualizar ou reajustar os dados.
 *
 * Fonte: Natural Earth, ne_110m_land (domínio público). Ver data/NOTICE.md.
 *
 * O arquivo publicado é um formato enxuto — { poligonos: [[lon, lat, ...], ...] }
 * com coordenadas em centésimos de grau — cerca de um terço do GeoJSON original.
 */

import { writeFile } from 'node:fs/promises';

const FONTE =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson';
const DESTINO = new URL('../simul_qfg/data/land-110m.json', import.meta.url);
const TOLERANCIA = 0.18; // graus, para o Douglas-Peucker
const CASAS = 2;

/** Simplificação de Douglas-Peucker sobre um anel [[lon, lat], ...]. */
function douglasPeucker(pontos, tol) {
  if (pontos.length < 3) return pontos;
  let maior = 0;
  let indice = 0;
  const [x1, y1] = pontos[0];
  const [x2, y2] = pontos[pontos.length - 1];
  for (let i = 1; i < pontos.length - 1; i += 1) {
    const d = distanciaPerpendicular(pontos[i], x1, y1, x2, y2);
    if (d > maior) {
      maior = d;
      indice = i;
    }
  }
  if (maior <= tol) return [pontos[0], pontos[pontos.length - 1]];
  return [
    ...douglasPeucker(pontos.slice(0, indice + 1), tol).slice(0, -1),
    ...douglasPeucker(pontos.slice(indice), tol),
  ];
}

function distanciaPerpendicular([px, py], x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function coletarAneis(geometria, destino) {
  if (geometria.type === 'Polygon') {
    destino.push(...geometria.coordinates);
  } else if (geometria.type === 'MultiPolygon') {
    for (const poligono of geometria.coordinates) destino.push(...poligono);
  }
}

const resposta = await fetch(FONTE);
if (!resposta.ok) throw new Error(`Falha ao baixar (${resposta.status}) — ${FONTE}`);
const geojson = await resposta.json();

const aneis = [];
for (const feicao of geojson.features) coletarAneis(feicao.geometry, aneis);

const poligonos = [];
for (const anel of aneis) {
  const simplificado = douglasPeucker(anel, TOLERANCIA);
  if (simplificado.length < 4) continue; // descarta ilhotas irrelevantes na escala
  const achatado = [];
  for (const [lon, lat] of simplificado) {
    achatado.push(Number(lon.toFixed(CASAS)), Number(lat.toFixed(CASAS)));
  }
  poligonos.push(achatado);
}

poligonos.sort((a, b) => b.length - a.length);

const saida = {
  fonte: 'Natural Earth — ne_110m_land (domínio público)',
  tolerancia: TOLERANCIA,
  poligonos,
};
await writeFile(DESTINO, JSON.stringify(saida));

const bytes = JSON.stringify(saida).length;
const vertices = poligonos.reduce((s, p) => s + p.length / 2, 0);
console.log(
  `${poligonos.length} polígonos, ${vertices} vértices, ${(bytes / 1024).toFixed(1)} KB`,
);
