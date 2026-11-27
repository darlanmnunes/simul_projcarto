/**
 * Superfícies de referência: elipsoides de revolução e esfera.
 *
 * A superfície é parametrizada pelas coordenadas geodésicas (φ, λ), de modo que
 * os parâmetros da primeira forma fundamental são u = φ e v = λ. Os raios de
 * curvatura M(φ) (seção meridiana) e N(φ) (grande normal) são exatamente o que
 * aparece nas quantidades fundamentais de Gauss da superfície:
 *
 *     e = M²        f = 0        g = N² cos²φ
 *
 * Notação da disciplina: a excentricidade é ε (ε² e ε′²), porque a letra e fica
 * reservada à QFG; a latitude isométrica é q, a autálica φ_A, a conforme φ_C,
 * e a função autálica de Snyder (q) passa a Q(φ). Em Snyder (1987) e no PROJ:
 * e, ψ, β, χ e q, respectivamente.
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
  const eps2 = 2 * f - f * f; // primeira excentricidade ao quadrado, ε²
  const a = base.a;
  const b = a * (1 - f); // semieixo menor
  return {
    ...base,
    b,
    eps2,
    eps: Math.sqrt(eps2),
    // segunda excentricidade ao quadrado, ε′² = ε²/(1 − ε²)
    epsLinha2: eps2 / (1 - eps2),
    ehSfera: f === 0,
  };
}

/** Raio de curvatura da seção meridiana, M(φ). */
export function raioMeridiano(sup, phi) {
  const s = Math.sin(phi);
  const w2 = 1 - sup.eps2 * s * s; // W² = 1 − ε² sen²φ
  return (sup.a * (1 - sup.eps2)) / Math.pow(w2, 1.5);
}

/** Grande normal N(φ): raio de curvatura da seção primeiro vertical. */
export function grandeNormal(sup, phi) {
  const s = Math.sin(phi);
  return sup.a / Math.sqrt(1 - sup.eps2 * s * s);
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
 * Comprimento do arco de meridiano do equador até φ, S(φ) (série em ε²),
 * necessário nas projeções Transversa de Mercator e Cônica Equidistante.
 * Snyder (1987), eq. 3-21.
 */
export function arcoMeridiano(sup, phi) {
  const { a, eps2: e2 } = sup; // e2 = ε², nome curto só dentro da série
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

/**
 * Função autálica Q(φ) (o q de Snyder, eq. 3-12). Dela saem a latitude
 * autálica φ_A e o raio da esfera autálica R_A, usados nas equivalentes.
 */
export function funcaoAutalica(sup, phi) {
  const { eps2, eps } = sup;
  const s = Math.sin(phi);
  if (eps2 === 0) return 2 * s;
  return (
    (1 - eps2) *
    (s / (1 - eps2 * s * s) - (1 / (2 * eps)) * Math.log((1 - eps * s) / (1 + eps * s)))
  );
}

/** Latitude isométrica q(φ) (o ψ de Snyder), base analítica das projeções conformes. */
export function latitudeIsometrica(sup, phi) {
  const { eps } = sup;
  const s = Math.sin(phi);
  const t = Math.tan(Math.PI / 4 + phi / 2);
  if (eps === 0) return Math.log(t);
  return Math.log(t * Math.pow((1 - eps * s) / (1 + eps * s), eps / 2));
}
