/**
 * Correspondência entre a notação da disciplina EAM 431 (usada no simulador)
 * e a de Snyder (1987) e das saídas do PROJ/pyproj, com o símbolo que a versão
 * anterior do simulador usava. Segue a tabela de correspondência do Apêndice A
 * do livro da disciplina (notação canônica de 2026).
 *
 * Os índices usam "_" (m_φ, φ_A), convertidos em subscrito na interface.
 */

export const CORRESPONDENCIA = [
  {
    grandeza: 'Quantidades fundamentais de Gauss na superfície de referência (SR)',
    disciplina: 'e, f, g',
    snyderProj: '-',
    anterior: 'E, F, G',
  },
  {
    grandeza: 'Quantidades fundamentais de Gauss na superfície de projeção (SP)',
    disciplina: 'E, F, G',
    snyderProj: '-',
    anterior: 'E′, F′, G′',
  },
  {
    grandeza: 'Fator de escala ao longo do meridiano',
    disciplina: 'm_φ',
    snyderProj: 'h (meridional_scale)',
    anterior: 'h',
  },
  {
    grandeza: 'Fator de escala ao longo do paralelo',
    disciplina: 'm_λ',
    snyderProj: 'k (parallel_scale)',
    anterior: 'k',
  },
  {
    grandeza: 'Semieixos da indicatriz de Tissot',
    disciplina: 'a, b',
    snyderProj: 'a, b (tissot_semimajor, tissot_semiminor)',
    anterior: 'a, b',
  },
  {
    grandeza: 'Ângulo entre as imagens do meridiano e do paralelo (SP)',
    disciplina: 'θ′',
    snyderProj: 'θ′ (meridian_parallel_angle)',
    anterior: 'θ′',
  },
  {
    grandeza: 'Fator de área',
    disciplina: 'σ',
    snyderProj: 's (areal_scale)',
    anterior: 'p',
  },
  {
    grandeza: 'Deformação angular máxima',
    disciplina: 'ϖ',
    snyderProj: 'ω (angular_distortion)',
    anterior: 'ω',
  },
  {
    grandeza: 'Ângulo entre as curvas paramétricas na SR, cos ω = f/√(eg)',
    disciplina: 'ω',
    snyderProj: '-',
    anterior: '-',
  },
  {
    grandeza: 'Fator de escala na origem ou na linha central',
    disciplina: 'k₀',
    snyderProj: 'k₀',
    anterior: 'k₀',
  },
  {
    grandeza: 'Primeira excentricidade',
    disciplina: 'ε (ε²)',
    snyderProj: 'e (e²)',
    anterior: 'e (e²)',
  },
  {
    grandeza: 'Latitude isométrica',
    disciplina: 'q',
    snyderProj: 'ψ',
    anterior: 'ψ',
  },
  {
    grandeza: 'Latitude autálica',
    disciplina: 'φ_A',
    snyderProj: 'β',
    anterior: 'β',
  },
  {
    grandeza: 'Latitude conforme',
    disciplina: 'φ_C',
    snyderProj: 'χ',
    anterior: 'χ',
  },
  {
    grandeza: 'Função autálica',
    disciplina: 'Q(φ)',
    snyderProj: 'q',
    anterior: 'q',
  },
  {
    grandeza: 'Raio da esfera autálica',
    disciplina: 'R_A',
    snyderProj: 'R_q',
    anterior: 'R_q',
  },
  {
    grandeza: 'Raio médio gaussiano, √(MN)',
    disciplina: 'R_m',
    snyderProj: '-',
    anterior: 'R',
  },
  {
    grandeza: 'Ângulo polar nas cônicas, nΔλ',
    disciplina: 'γ',
    snyderProj: 'θ',
    anterior: 'θ (só no código)',
  },
  {
    grandeza: 'Distância angular ao centro (azimutais)',
    disciplina: 'δ',
    snyderProj: 'c',
    anterior: 'c (só no código)',
  },
  {
    grandeza: 'Ângulo auxiliar da projeção de Mollweide',
    disciplina: 'τ',
    snyderProj: 'θ',
    anterior: 'θ (só no código)',
  },
];
