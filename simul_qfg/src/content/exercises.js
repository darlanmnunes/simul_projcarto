/**
 * Exercícios de verificação, ligados aos passos do roteiro.
 *
 * Cada exercício é respondido com o próprio simulador: o campo `estado` deixa a
 * cena no ponto exato em que a resposta pode ser lida ou deduzida. As respostas
 * numéricas são conferidas com tolerância explícita.
 *
 * O campo `grandeza` nomeia a métrica que responde ao enunciado; `test/content.test.js`
 * a usa para conferir o gabarito contra o próprio motor de cálculo — um exercício
 * com resposta errada é um erro de software, não de redação.
 */

export const EXERCICIOS = [
  {
    id: 'ex-f-zero',
    passo: 'primeira-forma',
    tipo: 'escolha',
    pergunta: 'Sobre o elipsoide parametrizado por (φ, λ), quanto vale f?',
    opcoes: ['f = 0', 'f = M·N', 'f = N² cos²φ', 'f depende da longitude'],
    resposta: 0,
    dica: 'f mede o produto escalar entre as direções do meridiano e do paralelo.',
    explicacao:
      'f = 0 porque meridianos e paralelos se cortam em ângulo reto sobre o elipsoide. ' +
      'Um f diferente de zero indicaria um sistema de coordenadas não ortogonal.',
  },
  {
    id: 'ex-g-polo',
    passo: 'primeira-forma',
    tipo: 'escolha',
    pergunta: 'O que acontece com g = N² cos²φ quando φ tende a 90°?',
    opcoes: [
      'Tende a zero: o paralelo degenera em um ponto',
      'Tende ao infinito: o paralelo cresce sem limite',
      'Tende a N²: o paralelo iguala o equador',
      'Fica indefinido porque N não existe no polo',
    ],
    resposta: 0,
    dica: 'O raio do paralelo é N cos φ. Quanto mede o paralelo de 90°?',
    explicacao:
      'No polo o paralelo se reduz a um ponto e g se anula. É por isso que m_λ = √G/√g ' +
      'perde sentido exatamente ali, e o simulador recusa o cálculo nos polos.',
  },
  {
    id: 'ex-mercator-60',
    grandeza: 'mLambda',
    passo: 'fatores-de-escala',
    tipo: 'numerico',
    pergunta:
      'Na Mercator esférica, em φ = 60°, qual é o fator de escala m_λ no paralelo? ' +
      '(leia no painel ou calcule: m_λ = sec φ)',
    estado: {
      projecao: 'mercator',
      superficie: 'ESFERA',
      params: { lon0: 0, lat1: 0 },
      lat: 60,
      lon: 0,
    },
    resposta: 2,
    tolerancia: 0.01,
    dica: 'sec 60° = 1 / cos 60° = 1 / 0,5.',
    explicacao:
      'm_λ = sec 60° = 2. Como a Mercator é conforme, m_φ vale o mesmo, e a área aparece ' +
      'multiplicada por σ = m_φ·m_λ = 4.',
  },
  {
    id: 'ex-mercator-area',
    grandeza: 'sigma',
    passo: 'fatores-de-escala',
    tipo: 'numerico',
    pergunta: 'Ainda em φ = 60° na Mercator esférica, quanto vale o fator de área σ?',
    estado: {
      projecao: 'mercator',
      superficie: 'ESFERA',
      params: { lon0: 0, lat1: 0 },
      lat: 60,
      lon: 0,
    },
    resposta: 4,
    tolerancia: 0.02,
    dica: 'Em uma projeção conforme, θ′ = 90° e σ = m_φ·m_λ.',
    explicacao:
      'σ = m_φ·m_λ·sen θ′ = 2 × 2 × 1 = 4. A Groenlândia parece ter o tamanho da África ' +
      'exatamente por causa desse fator.',
  },
  {
    id: 'ex-plate-carree',
    grandeza: 'mPhi',
    passo: 'plano',
    tipo: 'numerico',
    pergunta:
      'Na Equidistante Cilíndrica (Plate Carrée), qual é o valor de m_φ, em qualquer latitude?',
    estado: {
      projecao: 'equidistante_cilindrica',
      superficie: 'GRS80',
      params: { lon0: 0, lat1: 0 },
      lat: 35,
      lon: 0,
    },
    resposta: 1,
    tolerancia: 1e-4,
    dica: 'Nessa projeção y é o próprio comprimento do arco de meridiano.',
    explicacao:
      'm_φ = 1 sempre, porque √E·dφ = √e·dφ ao longo do meridiano. Ela é equidistante ' +
      'nos meridianos, e apenas neles.',
  },
  {
    id: 'ex-theta-sinusoidal',
    passo: 'theta',
    tipo: 'escolha',
    pergunta:
      'Na Sinusoidal, em φ = 45° e a 100° do meridiano central, o ângulo θ′ entre as imagens ' +
      'do meridiano e do paralelo é:',
    estado: {
      projecao: 'sinusoidal',
      superficie: 'GRS80',
      params: { lon0: 0 },
      lat: 45,
      lon: 100,
    },
    opcoes: ['Diferente de 90°, porque F ≠ 0', 'Exatamente 90°, porque f = 0 na superfície', 'Sempre 45°', 'Indefinido'],
    resposta: 0,
    dica: 'Leia F no painel de leitura. Ele é nulo?',
    explicacao:
      'F ≠ 0 e θ′ se afasta de 90°. A ortogonalidade do graticulado na superfície ' +
      'não obriga a ortogonalidade no mapa: é uma propriedade da projeção, não do elipsoide.',
  },
  {
    id: 'ex-equivalente',
    grandeza: 'sigma',
    passo: 'tissot',
    tipo: 'numerico',
    pergunta:
      'Na Cilíndrica Equivalente de Lambert com paralelo padrão em 30°, quanto vale σ em φ = 75°?',
    estado: {
      projecao: 'cilindrica_equivalente',
      superficie: 'GRS80',
      params: { lon0: 0, lat1: 30 },
      lat: 75,
      lon: 0,
    },
    resposta: 1,
    tolerancia: 1e-4,
    dica: 'O nome da projeção já responde. Confira no painel.',
    explicacao:
      'σ = 1 em todo o mapa: é a definição de equivalência. Em 75° a indicatriz está muito ' +
      'achatada (ϖ grande), mas sua área continua exata.',
  },
  {
    id: 'ex-tissot-varpi',
    passo: 'varpi-sigma',
    tipo: 'numerico',
    pergunta:
      'Uma indicatriz tem semieixos a = 1,4 e b = 0,8. Qual é a deformação angular máxima ϖ, em graus?',
    resposta: 31.66,
    tolerancia: 0.5,
    dica: 'sen(ϖ/2) = (a − b)/(a + b) = 0,6/2,2.',
    explicacao:
      'sen(ϖ/2) = 0,6/2,2 = 0,2727 → ϖ/2 = 15,83° → ϖ = 31,66°. Um ângulo medido no mapa pode ' +
      'diferir do verdadeiro em até esse valor.',
  },
  {
    id: 'ex-tissot-sigma',
    passo: 'varpi-sigma',
    tipo: 'numerico',
    pergunta: 'Para a mesma indicatriz (a = 1,4 e b = 0,8), quanto vale o fator de área σ?',
    resposta: 1.12,
    tolerancia: 0.01,
    dica: 'A área de uma elipse é π·a·b; a do círculo original, π.',
    explicacao: 'σ = a·b = 1,4 × 0,8 = 1,12: a área aparece 12 % maior do que a real.',
  },
  {
    id: 'ex-conforme-equivalente',
    passo: 'propriedades',
    tipo: 'escolha',
    pergunta: 'Uma mesma projeção pode ser conforme e equivalente ao mesmo tempo?',
    opcoes: [
      'Não: isso exigiria m_φ = m_λ = 1 em todo ponto, ou seja, uma isometria',
      'Sim, desde que os paralelos padrão sejam bem escolhidos',
      'Sim, mas apenas sobre a esfera',
      'Sim, na Cônica Conforme de Lambert',
    ],
    resposta: 0,
    dica: 'Junte as duas condições: m_φ = m_λ com θ′ = 90° e m_φ·m_λ·sen θ′ = 1.',
    explicacao:
      'Conformidade dá m_φ = m_λ e θ′ = 90°; equivalência dá m_φ·m_λ·sen θ′ = 1. Juntas obrigam ' +
      'm_φ = m_λ = 1 em toda parte, uma isometria entre superfícies de curvaturas diferentes, ' +
      'proibida pelo Theorema Egregium.',
  },
  {
    id: 'ex-utm-mc',
    grandeza: 'mLambda',
    passo: 'escolher',
    tipo: 'numerico',
    pergunta:
      'Na Transversa de Mercator com k₀ = 0,9996, qual o fator de escala sobre o meridiano central?',
    estado: {
      projecao: 'transversa_mercator',
      superficie: 'GRS80',
      params: { lon0: -45, lat0: 0, k0: 0.9996 },
      lat: -20,
      lon: -45,
    },
    resposta: 0.9996,
    tolerancia: 1e-5,
    dica: 'É o próprio k₀: foi para isso que ele foi introduzido.',
    explicacao:
      'm_λ = k₀ = 0,9996 no meridiano central. O coeficiente reduz a escala no centro do fuso ' +
      'para que o excesso nas bordas fique menor, distribuindo melhor o erro.',
  },
  {
    id: 'ex-utm-ppm',
    passo: 'escolher',
    tipo: 'numerico',
    pergunta:
      'Esse fator corresponde a qual desvio de escala, em ppm? (use sinal negativo para redução)',
    resposta: -400,
    tolerancia: 2,
    dica: '(m_λ − 1) × 10⁶.',
    explicacao:
      '(0,9996 − 1) × 10⁶ = −400 ppm, ou seja, 40 cm por quilômetro. Em uma poligonal de ' +
      '10 km, a distância na carta é 4 m menor que a medida no terreno reduzida ao elipsoide.',
  },
  {
    id: 'ex-egregium',
    passo: 'egregium',
    tipo: 'escolha',
    pergunta: 'Por que o Theorema Egregium impede uma projeção sem deformação alguma?',
    opcoes: [
      'Porque a curvatura é intrínseca e K = 1/(MN) ≠ 0 no elipsoide, enquanto K = 0 no plano',
      'Porque o elipsoide não é uma superfície regular',
      'Porque as fórmulas de projeção são sempre aproximadas',
      'Porque falta precisão nos parâmetros do elipsoide',
    ],
    resposta: 0,
    dica: 'Duas superfícies isométricas têm a mesma curvatura em pontos correspondentes.',
    explicacao:
      'A curvatura se calcula só a partir de e, f, g e suas derivadas. Como ela difere entre ' +
      'elipsoide e plano, não existe correspondência que preserve todas as distâncias, ' +
      'nem hoje, nem nunca.',
  },
];

export const EXERCICIOS_POR_PASSO = EXERCICIOS.reduce((mapa, ex) => {
  (mapa[ex.passo] = mapa[ex.passo] || []).push(ex);
  return mapa;
}, {});
