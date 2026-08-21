/**
 * Superfícies de referência: elipsoides de revolução e esfera.
 *
 * A superfície é parametrizada pelas coordenadas geodésicas (φ, λ), de modo que
 * os parâmetros da primeira forma fundamental são u = φ e v = λ. Os raios de
 * curvatura M(φ) (seção meridiana) e N(φ) (grande normal) são exatamente o que
 * aparece nas quantidades fundamentais de Gauss da superfície:
 *
 *     E = M²        F = 0        G = N² cos²φ
 *
 * Referência: Snyder (1987), "Map Projections — A Working Manual", eqs. 4-18/4-20;
 * Torge (2001), "Geodesy", cap. 4.
 */

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

/**
 * Catálogo de superfícies de referência.
 * `f` é o achatamento; para a esfera, f = 0 e o raio adotado é o autálico do
 * GRS80 (mesma área do elipsoide), escolha usual quando se quer comparar
 * projeções equivalentes nas versões esférica e elipsoidal.
 */
export const SUPERFICIES = {
  GRS80: {
    id: 'GRS80',
    nome: 'GRS80 / SIRGAS2000',
    descricao: 'Elipsoide de referência do SIRGAS2000, oficial no Brasil.',
    a: 6378137.0,
    f: 1 / 298.257222101,
  },
  WGS84: {
    id: 'WGS84',
    nome: 'WGS84',
    descricao: 'Elipsoide do sistema GPS; difere do GRS80 na 9ª casa do achatamento.',
    a: 6378137.0,
    f: 1 / 298.257223563,
  },
  ESFERA: {
    id: 'ESFERA',
    nome: 'Esfera autálica (R = 6 371 007,181 m)',
    descricao: 'Esfera de mesma área do GRS80; caso didático em que M = N = R.',
    a: 6371007.181,
    f: 0,
  },
};

/** Cria o objeto de trabalho de uma superfície, com as constantes derivadas. */
export function criarSuperficie(id) {
  const base = SUPERFICIES[id];
  if (!base) throw new Error(`Superfície desconhecida: ${id}`);
  const f = base.f;
  const e2 = 2 * f - f * f; // primeira excentricidade ao quadrado
  const a = base.a;
  const b = a * (1 - f); // semieixo menor
  return {
    ...base,
    b,
    e2,
    e: Math.sqrt(e2),
    // segunda excentricidade ao quadrado, usada na Transversa de Mercator
    ep2: e2 / (1 - e2),
    ehSfera: f === 0,
  };
}

/** Raio de curvatura da seção meridiana, M(φ). */
export function raioMeridiano(sup, phi) {
  const s = Math.sin(phi);
  const w2 = 1 - sup.e2 * s * s;
  return (sup.a * (1 - sup.e2)) / Math.pow(w2, 1.5);
}

/** Grande normal N(φ): raio de curvatura da seção primeiro vertical. */
export function grandeNormal(sup, phi) {
  const s = Math.sin(phi);
  return sup.a / Math.sqrt(1 - sup.e2 * s * s);
}

/** Raio do paralelo, r(φ) = N cos φ. */
export function raioParalelo(sup, phi) {
  return grandeNormal(sup, phi) * Math.cos(phi);
}

/**
 * Curvatura gaussiana K = 1/(M·N).
 * É o invariante do Theorema Egregium: como no plano K = 0, nenhuma projeção
 * do elipsoide no plano pode ser isométrica (preservar todas as distâncias).
 */
export function curvaturaGaussiana(sup, phi) {
  return 1 / (raioMeridiano(sup, phi) * grandeNormal(sup, phi));
}

/**
 * Comprimento do arco de meridiano do equador até φ (série em e²),
 * necessário nas projeções Transversa de Mercator e Cônica Equidistante.
 * Snyder (1987), eq. 3-21.
 */
export function arcoMeridiano(sup, phi) {
  const { a, e2 } = sup;
  if (e2 === 0) return a * phi;
  const e4 = e2 * e2;
  const e6 = e4 * e2;
  return (
    a *
    ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi -
      ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi) -
      ((35 * e6) / 3072) * Math.sin(6 * phi))
  );
}

/** Latitude autálica β(φ) e raio da esfera autálica — usados nas equivalentes. */
export function qAutalico(sup, phi) {
  const { e2, e } = sup;
  const s = Math.sin(phi);
  if (e2 === 0) return 2 * s;
  return (
    (1 - e2) *
    (s / (1 - e2 * s * s) - (1 / (2 * e)) * Math.log((1 - e * s) / (1 + e * s)))
  );
}

/** Latitude isométrica ψ(φ), base analítica das projeções conformes. */
export function latitudeIsometrica(sup, phi) {
  const { e } = sup;
  const s = Math.sin(phi);
  const t = Math.tan(Math.PI / 4 + phi / 2);
  if (e === 0) return Math.log(t);
  return Math.log(t * Math.pow((1 - e * s) / (1 + e * s), e / 2));
}
