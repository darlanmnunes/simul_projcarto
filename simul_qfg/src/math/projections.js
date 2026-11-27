/**
 * Registro de projeções cartográficas.
 *
 * Cada projeção fornece apenas as EQUAÇÕES DIRETAS x = x(φ,λ), y = y(φ,λ).
 * Tudo o mais (E, F, G, m_φ, m_λ, θ′, Tissot, ϖ, σ) é obtido pelo motor de
 * `gauss.js` a partir das derivadas numéricas. É esse o ponto pedagógico:
 * as três quantidades fundamentais de Gauss extraem toda a informação
 * métrica da projeção sem que se precise saber nada além de suas equações.
 *
 * Fórmulas: Snyder, J. P. (1987). Map Projections — A Working Manual.
 * USGS Professional Paper 1395. Transversa de Mercator pela série de Krüger
 * (EPSG Guidance Note 7-2, método 9807).
 *
 * Latitudes auxiliares: as projeções conformes são construídas sobre a
 * latitude conforme φ_C e as equivalentes sobre a latitude autálica φ_A, o que
 * preserva exatamente a propriedade também no elipsoide.
 *
 * Notação da disciplina (entre parênteses, a de Snyder): ε (e), q (ψ),
 * φ_C (χ), φ_A (β), Q(φ) (q), R_A (R_q), γ = nΔλ nas cônicas (θ), δ nas
 * azimutais (c) e τ na Mollweide (θ). As funções m(φ) e t(φ) de Snyder
 * mantêm o nome do autor (mSnyder, tSnyder).
 */

import {
  DEG,
  arcoMeridiano,
  grandeNormal,
  latitudeIsometrica,
  funcaoAutalica,
  raioMeridiano,
} from './ellipsoid.js';

const HALF_PI = Math.PI / 2;

/* ---------------------------------------------------------------- auxiliares */

/** Latitude conforme φ_C: torna qualquer projeção conforme esférica exata. */
function latitudeConforme(sup, phi) {
  if (sup.eps2 === 0) return phi;
  return 2 * Math.atan(Math.exp(latitudeIsometrica(sup, phi))) - HALF_PI;
}

/** Constantes da esfera autálica (mesma área do elipsoide): Q_p e R_A. */
function constantesAutalicas(sup) {
  const Qp = funcaoAutalica(sup, HALF_PI);
  return { Qp, RA: sup.a * Math.sqrt(Qp / 2) };
}

/** Latitude autálica φ_A = arcsen(Q(φ)/Q_p). */
function latitudeAutalica(sup, phi, Qp) {
  if (sup.eps2 === 0) return phi;
  const razao = funcaoAutalica(sup, phi) / Qp;
  return Math.asin(Math.max(-1, Math.min(1, razao)));
}

/** m(φ) = cos φ / √(1 − ε² sen²φ), Snyder eq. 14-15 (não é fator de escala). */
function mSnyder(sup, phi) {
  const s = Math.sin(phi);
  return Math.cos(phi) / Math.sqrt(1 - sup.eps2 * s * s);
}

/** t(φ) = exp(−q), com q a latitude isométrica, Snyder eq. 15-9. */
function tSnyder(sup, phi) {
  return Math.exp(-latitudeIsometrica(sup, phi));
}

/**
 * Δλ SEM normalização, usado dentro das equações diretas.
 *
 * As derivadas parciais são obtidas numericamente, avaliando x e y em λ ± Δ;
 * se a equação direta normalizasse Δλ, ela seria descontínua no antimeridiano
 * e o jacobiano ali seria lixo. Por isso o wrap acontece uma única vez, na
 * entrada (ver `normalizarLongitude`), e nunca dentro de `forward`.
 */
function dLambda(lam, lam0) {
  return lam - lam0;
}

/** Normaliza a diferença de longitude para (−π, π]. */
export function deltaLongitude(lam, lam0) {
  let d = lam - lam0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

/** Distância angular esférica entre o centro (φ0, λ0) e o ponto (φ, λ). */
function cosDistanciaAngular(phi0, phi, dLam) {
  return (
    Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(dLam)
  );
}

/* -------------------------------------------------------- descrição de params */

const P = {
  lon0: { id: 'lon0', rotulo: 'Meridiano central λ₀', min: -180, max: 180, passo: 1, padrao: 0 },
  lat0: { id: 'lat0', rotulo: 'Latitude de origem φ₀', min: -90, max: 90, passo: 1, padrao: 0 },
  latCentro: { id: 'lat0', rotulo: 'Latitude do centro φ₀', min: -90, max: 90, passo: 1, padrao: 0 },
  lat1: { id: 'lat1', rotulo: 'Paralelo padrão φ₁', min: -89, max: 89, passo: 1, padrao: 0 },
  lat1c: { id: 'lat1', rotulo: 'Paralelo padrão φ₁', min: -89, max: 89, passo: 1, padrao: 20 },
  lat2c: { id: 'lat2', rotulo: 'Paralelo padrão φ₂', min: -89, max: 89, passo: 1, padrao: 60 },
  k0: { id: 'k0', rotulo: 'Fator de escala k₀', min: 0.99, max: 1.01, passo: 0.0001, padrao: 1 },
  k0utm: { id: 'k0', rotulo: 'Fator de escala k₀', min: 0.9990, max: 1.0, passo: 0.0001, padrao: 0.9996 },
};

/* ------------------------------------------------------------- as projeções */

export const PROJECOES = [
  {
    id: 'equidistante_cilindrica',
    nome: 'Equidistante Cilíndrica (Plate Carrée)',
    classe: 'Cilíndrica',
    propriedade: 'equidistante',
    exataNoElipsoide: true,
    nota:
      'A mais simples de todas: y é o próprio comprimento do arco de meridiano, logo m_φ = 1 em toda parte. ' +
      'Como m_λ = 1/cos φ cresce sem limite, ela não é conforme nem equivalente: é o contraexemplo perfeito.',
    params: [P.lon0, P.lat1],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi1 = p.lat1 * DEG;
      const escalaX = grandeNormal(sup, phi1) * Math.cos(phi1);
      return {
        forward(phi, lam) {
          return { x: escalaX * dLambda(lam, lam0), y: arcoMeridiano(sup, phi) };
        },
        dominio: () => true,
      };
    },
  },

  {
    id: 'mercator',
    nome: 'Mercator',
    classe: 'Cilíndrica',
    propriedade: 'conforme',
    exataNoElipsoide: true,
    nota:
      'Construída para que E/e = G/g e F = 0 em todo ponto: m_φ = m_λ, as indicatrizes de Tissot são ' +
      'círculos e ϖ = 0. O preço é a área, que explode com sec²φ nas altas latitudes.',
    params: [P.lon0, P.lat1],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi1 = p.lat1 * DEG;
      const R = grandeNormal(sup, phi1) * Math.cos(phi1);
      return {
        forward(phi, lam) {
          return { x: R * dLambda(lam, lam0), y: R * latitudeIsometrica(sup, phi) };
        },
        dominio: (phi) => Math.abs(phi) < 85 * DEG,
      };
    },
  },

  {
    id: 'cilindrica_equivalente',
    nome: 'Cilíndrica Equivalente de Lambert',
    classe: 'Cilíndrica',
    propriedade: 'equivalente',
    exataNoElipsoide: true,
    nota:
      'Aqui vale √(EG − F²) = √(eg − f²): a área do elemento diferencial é preservada (σ = 1). ' +
      'O achatamento das indicatrizes junto aos polos mostra o custo em deformação angular.',
    params: [P.lon0, P.lat1],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi1 = p.lat1 * DEG;
      const k1 = mSnyder(sup, phi1);
      return {
        forward(phi, lam) {
          return {
            x: sup.a * k1 * dLambda(lam, lam0),
            y: (sup.a * funcaoAutalica(sup, phi)) / (2 * k1),
          };
        },
        dominio: () => true,
      };
    },
  },

  {
    id: 'transversa_mercator',
    nome: 'Transversa de Mercator (Gauss-Krüger / UTM)',
    classe: 'Cilíndrica transversa',
    propriedade: 'conforme',
    exataNoElipsoide: true,
    limitarZona: 24,
    nota:
      'Base do sistema UTM. Conforme (m_φ = m_λ, ϖ = 0), com fator de escala mínimo igual a k₀ sobre o ' +
      'meridiano central e crescendo com o afastamento: daí a divisão do mundo em fusos de 6°.',
    params: [P.lon0, P.lat0, P.k0utm],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      const k0 = p.k0;
      // Série de Krüger (EPSG 9807), 4 termos: exata ao milímetro dentro do fuso.
      const n = sup.f / (2 - sup.f);
      const n2 = n * n;
      const n3 = n2 * n;
      const n4 = n3 * n;
      const B = (sup.a / (1 + n)) * (1 + n2 / 4 + n4 / 64);
      const h1 = n / 2 - (2 / 3) * n2 + (5 / 16) * n3 + (41 / 180) * n4;
      const h2 = (13 / 48) * n2 - (3 / 5) * n3 + (557 / 1440) * n4;
      const h3 = (61 / 240) * n3 - (103 / 140) * n4;
      const h4 = (49561 / 161280) * n4;
      const eps = sup.eps;

      // latitude conforme φ_C a partir da latitude isométrica q
      const xi = (phi) => {
        const s = Math.sin(phi);
        const q = Math.asinh(Math.tan(phi)) - eps * Math.atanh(eps * s);
        return Math.atan(Math.sinh(q));
      };
      const M0 = phi0 === 0 ? 0 : B * xiSerie(xi(phi0), 0).xi;

      function xiSerie(xi0, eta0) {
        const xiF =
          xi0 +
          h1 * Math.sin(2 * xi0) * Math.cosh(2 * eta0) +
          h2 * Math.sin(4 * xi0) * Math.cosh(4 * eta0) +
          h3 * Math.sin(6 * xi0) * Math.cosh(6 * eta0) +
          h4 * Math.sin(8 * xi0) * Math.cosh(8 * eta0);
        const etaF =
          eta0 +
          h1 * Math.cos(2 * xi0) * Math.sinh(2 * eta0) +
          h2 * Math.cos(4 * xi0) * Math.sinh(4 * eta0) +
          h3 * Math.cos(6 * xi0) * Math.sinh(6 * eta0) +
          h4 * Math.cos(8 * xi0) * Math.sinh(8 * eta0);
        return { xi: xiF, eta: etaF };
      }

      return {
        forward(phi, lam) {
          const dLam = dLambda(lam, lam0);
          const phiC = xi(phi);
          const eta0 = Math.atanh(Math.cos(phiC) * Math.sin(dLam));
          const arg = Math.sin(phiC) * Math.cosh(eta0);
          const xi0 = Math.asin(Math.max(-1, Math.min(1, arg)));
          const { xi: xiF, eta: etaF } = xiSerie(xi0, eta0);
          return { x: k0 * B * etaF, y: k0 * (B * xiF - M0) };
        },
        dominio: (phi, lam) =>
          Math.abs(deltaLongitude(lam, lam0)) < 24 * DEG && Math.abs(phi) < 89.5 * DEG,
      };
    },
  },

  {
    id: 'conica_conforme_lambert',
    nome: 'Cônica Conforme de Lambert',
    classe: 'Cônica',
    propriedade: 'conforme',
    exataNoElipsoide: true,
    nota:
      'Dois paralelos-padrão onde m_φ = m_λ = 1. Entre eles a escala é menor que 1, fora deles maior: ' +
      'o comportamento clássico da secância, visível no gráfico de perfil de m_φ.',
    params: [P.lon0, P.lat0, P.lat1c, P.lat2c],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      let phi1 = p.lat1 * DEG;
      let phi2 = p.lat2 * DEG;
      if (Math.abs(phi1) < 1e-9 && Math.abs(phi2) < 1e-9) phi1 = phi2 = 1e-6;
      const m1 = mSnyder(sup, phi1);
      const m2 = mSnyder(sup, phi2);
      const t1 = tSnyder(sup, phi1);
      const t2 = tSnyder(sup, phi2);
      const n =
        Math.abs(phi1 - phi2) < 1e-9
          ? Math.sin(phi1)
          : (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2));
      // constante de integração C (o F de Snyder, eq. 15-10)
      const C = m1 / (n * Math.pow(t1, n));
      const rho0 = sup.a * C * Math.pow(tSnyder(sup, phi0), n);
      return {
        forward(phi, lam) {
          const rho = sup.a * C * Math.pow(tSnyder(sup, phi), n);
          const gamma = n * dLambda(lam, lam0); // γ = nΔλ (θ em Snyder)
          return { x: rho * Math.sin(gamma), y: rho0 - rho * Math.cos(gamma) };
        },
        // apenas o polo oposto ao vértice do cone escapa ao domínio
        dominio: (phi) => (n > 0 ? phi > -89.5 * DEG : phi < 89.5 * DEG),
      };
    },
  },

  {
    id: 'conica_equivalente_albers',
    nome: 'Cônica Equivalente de Albers',
    classe: 'Cônica',
    propriedade: 'equivalente',
    exataNoElipsoide: true,
    nota:
      'A equivalente cônica usada nos mapas temáticos do IBGE. σ = 1 em todo o mapa; compare as ' +
      'indicatrizes: mudam de forma, nunca de área.',
    params: [P.lon0, P.lat0, P.lat1c, P.lat2c],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      let phi1 = p.lat1 * DEG;
      let phi2 = p.lat2 * DEG;
      if (Math.abs(phi1 - phi2) < 1e-9 && Math.abs(phi1) < 1e-9) phi1 = phi2 = 1e-6;
      const m1 = mSnyder(sup, phi1);
      const m2 = mSnyder(sup, phi2);
      const Q1 = funcaoAutalica(sup, phi1);
      const Q2 = funcaoAutalica(sup, phi2);
      const n =
        Math.abs(phi1 - phi2) < 1e-9
          ? Math.sin(phi1)
          : (m1 * m1 - m2 * m2) / (Q2 - Q1);
      const C = m1 * m1 + n * Q1;
      const rhoDe = (phi) => (sup.a * Math.sqrt(Math.max(0, C - n * funcaoAutalica(sup, phi)))) / n;
      const rho0 = rhoDe(phi0);
      return {
        forward(phi, lam) {
          const rho = rhoDe(phi);
          const gamma = n * dLambda(lam, lam0); // γ = nΔλ
          return { x: rho * Math.sin(gamma), y: rho0 - rho * Math.cos(gamma) };
        },
        dominio: (phi) => C - n * funcaoAutalica(sup, phi) > 1e-9,
      };
    },
  },

  {
    id: 'conica_equidistante',
    nome: 'Cônica Equidistante',
    classe: 'Cônica',
    propriedade: 'equidistante',
    exataNoElipsoide: true,
    nota:
      'Os meridianos são retas em verdadeira grandeza: m_φ = 1 sempre. Nem conforme, nem equivalente: ' +
      'as três propriedades são mutuamente exclusivas, e isso decorre diretamente das QFG.',
    params: [P.lon0, P.lat0, P.lat1c, P.lat2c],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      let phi1 = p.lat1 * DEG;
      let phi2 = p.lat2 * DEG;
      if (Math.abs(phi1) < 1e-9 && Math.abs(phi2) < 1e-9) phi1 = phi2 = 1e-6;
      const m1 = mSnyder(sup, phi1);
      const m2 = mSnyder(sup, phi2);
      const M1 = arcoMeridiano(sup, phi1);
      const M2 = arcoMeridiano(sup, phi2);
      const n =
        Math.abs(phi1 - phi2) < 1e-9 ? Math.sin(phi1) : (sup.a * (m1 - m2)) / (M2 - M1);
      // constante de integração C (o G de Snyder, eq. 16-3)
      const C = m1 / n + M1 / sup.a;
      const rho0 = sup.a * C - arcoMeridiano(sup, phi0);
      return {
        forward(phi, lam) {
          const rho = sup.a * C - arcoMeridiano(sup, phi);
          const gamma = n * dLambda(lam, lam0); // γ = nΔλ
          return { x: rho * Math.sin(gamma), y: rho0 - rho * Math.cos(gamma) };
        },
        dominio: (phi) => sup.a * C - arcoMeridiano(sup, phi) > 1e-6,
      };
    },
  },

  {
    id: 'estereografica',
    nome: 'Estereográfica (oblíqua/polar)',
    classe: 'Azimutal',
    propriedade: 'conforme',
    exataNoElipsoide: true,
    nota:
      'Única azimutal conforme. Construída sobre a latitude conforme φ_C, mantém m_φ = m_λ e ϖ = 0 também ' +
      'no elipsoide. Escolha φ₀ = 90° para a estereográfica polar.',
    params: [P.lon0, P.latCentro, P.k0],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      const k0 = p.k0;
      const R = sup.a;
      const phiC0 = latitudeConforme(sup, phi0);
      return {
        forward(phi, lam) {
          const phiC = latitudeConforme(sup, phi);
          const dLam = dLambda(lam, lam0);
          const cosDelta = cosDistanciaAngular(phiC0, phiC, dLam);
          const kk = (2 * k0 * R) / (1 + cosDelta);
          return {
            x: kk * Math.cos(phiC) * Math.sin(dLam),
            y:
              kk *
              (Math.cos(phiC0) * Math.sin(phiC) - Math.sin(phiC0) * Math.cos(phiC) * Math.cos(dLam)),
          };
        },
        dominio(phi, lam) {
          const phiC = latitudeConforme(sup, phi);
          return cosDistanciaAngular(phiC0, phiC, deltaLongitude(lam, lam0)) > Math.cos(179 * DEG);
        },
      };
    },
  },

  {
    id: 'azimutal_equivalente',
    nome: 'Azimutal Equivalente de Lambert',
    classe: 'Azimutal',
    propriedade: 'equivalente',
    exataNoElipsoide: true,
    nota:
      'Construída sobre a latitude autálica φ_A e o raio autálico R_A, preserva a área exatamente ' +
      '(σ = 1), inclusive no elipsoide. Mostra o hemisfério inteiro em um disco.',
    params: [P.lon0, P.latCentro],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      const { Qp, RA } = constantesAutalicas(sup);
      const phiA0 = latitudeAutalica(sup, phi0, Qp);
      return {
        forward(phi, lam) {
          const phiA = latitudeAutalica(sup, phi, Qp);
          const dLam = dLambda(lam, lam0);
          const cosDelta = cosDistanciaAngular(phiA0, phiA, dLam);
          const kk = RA * Math.sqrt(2 / Math.max(1e-12, 1 + cosDelta));
          return {
            x: kk * Math.cos(phiA) * Math.sin(dLam),
            y:
              kk *
              (Math.cos(phiA0) * Math.sin(phiA) -
                Math.sin(phiA0) * Math.cos(phiA) * Math.cos(dLam)),
          };
        },
        dominio(phi, lam) {
          const phiA = latitudeAutalica(sup, phi, Qp);
          return cosDistanciaAngular(phiA0, phiA, deltaLongitude(lam, lam0)) > Math.cos(179 * DEG);
        },
      };
    },
  },

  {
    id: 'azimutal_equidistante',
    nome: 'Azimutal Equidistante',
    classe: 'Azimutal',
    propriedade: 'equidistante',
    exataNoElipsoide: false,
    nota:
      'Todas as distâncias medidas A PARTIR DO CENTRO estão em verdadeira grandeza (fator de escala 1 na ' +
      'direção radial). Equidistância é sempre uma propriedade direcional, nunca global.',
    params: [P.lon0, P.latCentro],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      // Raio médio de Gauss no ponto central: melhor esfera local.
      const R = Math.sqrt(raioMeridiano(sup, phi0) * grandeNormal(sup, phi0));
      return {
        forward(phi, lam) {
          const dLam = dLambda(lam, lam0);
          const cosDelta = Math.max(-1, Math.min(1, cosDistanciaAngular(phi0, phi, dLam)));
          const delta = Math.acos(cosDelta); // distância angular ao centro (c em Snyder)
          const kk = Math.abs(delta) < 1e-12 ? R : (R * delta) / Math.sin(delta);
          return {
            x: kk * Math.cos(phi) * Math.sin(dLam),
            y:
              kk *
              (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(dLam)),
          };
        },
        dominio: (phi, lam) =>
          cosDistanciaAngular(phi0, phi, deltaLongitude(lam, lam0)) > Math.cos(179.4 * DEG),
      };
    },
  },

  {
    id: 'ortografica',
    nome: 'Ortográfica',
    classe: 'Azimutal',
    propriedade: 'afilática',
    exataNoElipsoide: false,
    nota:
      'A vista do espaço infinito: nem conforme, nem equivalente, nem equidistante. Serve para ver ' +
      'as três deformações agindo ao mesmo tempo, crescendo até o limbo.',
    params: [P.lon0, P.latCentro],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const phi0 = p.lat0 * DEG;
      const R = Math.sqrt(raioMeridiano(sup, phi0) * grandeNormal(sup, phi0));
      return {
        forward(phi, lam) {
          const dLam = dLambda(lam, lam0);
          return {
            x: R * Math.cos(phi) * Math.sin(dLam),
            y:
              R *
              (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(dLam)),
          };
        },
        dominio: (phi, lam) => cosDistanciaAngular(phi0, phi, deltaLongitude(lam, lam0)) > 0.001,
      };
    },
  },

  {
    id: 'sinusoidal',
    nome: 'Sinusoidal (Sanson-Flamsteed)',
    classe: 'Pseudocilíndrica',
    propriedade: 'equivalente',
    exataNoElipsoide: true,
    nota:
      'Pseudocilíndrica equivalente: F ≠ 0 fora do meridiano central, ou seja, meridianos e paralelos ' +
      'deixam de se cortar em ângulo reto. É o caso ideal para entender o papel de F.',
    params: [P.lon0],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      return {
        forward(phi, lam) {
          return {
            x: grandeNormal(sup, phi) * Math.cos(phi) * dLambda(lam, lam0),
            y: arcoMeridiano(sup, phi),
          };
        },
        dominio: () => true,
      };
    },
  },

  {
    id: 'mollweide',
    nome: 'Mollweide',
    classe: 'Pseudocilíndrica',
    propriedade: 'equivalente',
    exataNoElipsoide: true,
    nota:
      'Equivalente de contorno elíptico, sobre a esfera autálica. Compare a deformação angular ϖ nos ' +
      'cantos com a do centro do mapa.',
    params: [P.lon0],
    preparar(sup, p) {
      const lam0 = p.lon0 * DEG;
      const { Qp, RA } = constantesAutalicas(sup);
      return {
        forward(phi, lam) {
          const phiA = latitudeAutalica(sup, phi, Qp);
          const tau = resolverMollweide(phiA);
          return {
            x: ((2 * Math.SQRT2) / Math.PI) * RA * dLambda(lam, lam0) * Math.cos(tau),
            y: Math.SQRT2 * RA * Math.sin(tau),
          };
        },
        dominio: () => true,
      };
    },
  },
];

/** Resolve 2τ + sen 2τ = π sen φ_A por Newton-Raphson (τ é o θ de Snyder). */
function resolverMollweide(phiA) {
  if (Math.abs(Math.abs(phiA) - HALF_PI) < 1e-9) return Math.sign(phiA) * HALF_PI;
  let tau = phiA;
  for (let i = 0; i < 30; i += 1) {
    const num = 2 * tau + Math.sin(2 * tau) - Math.PI * Math.sin(phiA);
    const den = 2 + 2 * Math.cos(2 * tau);
    if (Math.abs(den) < 1e-12) break;
    const passo = num / den;
    tau -= passo;
    if (Math.abs(passo) < 1e-12) break;
  }
  return tau;
}

export const PROJECOES_POR_ID = Object.fromEntries(PROJECOES.map((d) => [d.id, d]));

/** Parâmetros padrão de uma projeção, em graus. */
export function parametrosPadrao(id) {
  const def = PROJECOES_POR_ID[id];
  const out = {};
  for (const par of def.params) out[par.id] = par.padrao;
  return out;
}

/** Traz λ para o intervalo (λ₀ − π, λ₀ + π], centrado no meridiano da projeção. */
export function normalizarLongitude(lam, lam0) {
  return lam0 + deltaLongitude(lam, lam0);
}

/**
 * Instancia uma projeção: devolve `forward`, o teste de domínio e os metadados.
 * As constantes dependentes dos parâmetros são calculadas uma única vez.
 *
 * `forward` espera λ já normalizado em torno do meridiano central — use
 * `normalizarLongitude`. Fora desse intervalo o resultado continua analítico,
 * porém cai fora da folha do mapa.
 */
export function criarProjecao(id, sup, params) {
  const def = PROJECOES_POR_ID[id];
  if (!def) throw new Error(`Projeção desconhecida: ${id}`);
  const p = { ...parametrosPadrao(id), ...params };
  const { forward, dominio } = def.preparar(sup, p);
  return {
    def,
    id,
    params: p,
    superficie: sup,
    forward,
    dominio,
    // meridiano central, em radianos: origem de toda amostragem em longitude
    lam0: (p.lon0 || 0) * DEG,
    // meia-largura útil em longitude; a Transversa de Mercator só faz sentido
    // dentro de um fuso, as demais cobrem o globo inteiro
    limiteLambda: (def.limitarZona ? def.limitarZona : 180) * DEG,
    // true quando o cálculo recai sobre uma esfera local em vez do elipsoide
    modoEsferico: !def.exataNoElipsoide && !sup.ehSfera,
  };
}
