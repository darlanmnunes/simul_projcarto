# simul_qfg - as três quantidades fundamentais de Gauss

[![Abrir o simulador](https://img.shields.io/badge/abrir-o%20simulador-8C1A1D)](https://darlanmnunes.github.io/simul_projcarto/simul_qfg/)

Simulador das **quantidades fundamentais de Gauss (QFG)**, os coeficientes da primeira forma
fundamental, e de tudo o que delas decorre nas projeções cartográficas: fatores de escala,
indicatriz de Tissot, fator de área, deformação angular e a classificação das projeções. Faz parte
de [Projeções Cartográficas em interação](../README.md), da disciplina EAM 431 - Projeções
Cartográficas (UFV).

Abra a versão publicada em [`/simul_qfg/`](https://darlanmnunes.github.io/simul_projcarto/simul_qfg/)
ou sirva a pasta do repositório por HTTP (ver o [README da raiz](../README.md#como-usar)).

## Notação

O simulador usa a notação da disciplina EAM 431: **minúsculas (e, f, g) na superfície de referência
(SR) e maiúsculas (E, F, G) na superfície de projeção (SP)**; o apóstrofo marca ângulos medidos na
SP, como θ′. Quem estuda por Snyder (1987) ou usa as saídas do PROJ/pyproj
(`pyproj.Proj.get_factors`) encontra a correspondência abaixo, que também aparece no próprio
simulador, no bloco "Notação" do fim da página.

| Grandeza | Na disciplina (e no simulador) | Snyder (1987) e PROJ | Versão anterior do simulador |
|---|---|---|---|
| QFG na superfície de referência | e, f, g | - | E, F, G |
| QFG na superfície de projeção | E, F, G | - | E′, F′, G′ |
| Fator de escala ao longo do meridiano | m<sub>φ</sub> | h (`meridional_scale`) | h |
| Fator de escala ao longo do paralelo | m<sub>λ</sub> | k (`parallel_scale`) | k |
| Semieixos da indicatriz de Tissot | a, b | a, b (`tissot_semimajor`, `tissot_semiminor`) | a, b |
| Ângulo entre as imagens do meridiano e do paralelo (SP) | θ′ | θ′ (`meridian_parallel_angle`) | θ′ |
| Fator de área | σ | s (`areal_scale`) | p |
| Deformação angular máxima | ϖ | ω (`angular_distortion`) | ω |
| Ângulo entre as curvas paramétricas na SR, cos ω = f/√(eg) | ω | - | - |
| Fator de escala na origem ou na linha central | k₀ | k₀ | k₀ |
| Primeira excentricidade | ε (ε²) | e (e²) | e (e²) |
| Latitude isométrica | q | ψ | ψ |
| Latitude autálica | φ<sub>A</sub> | β | β |
| Latitude conforme | φ<sub>C</sub> | χ | χ |
| Função autálica | Q(φ) | q | q |
| Raio da esfera autálica | R<sub>A</sub> | R<sub>q</sub> | R<sub>q</sub> |
| Raio médio gaussiano, √(MN) | R<sub>m</sub> | - | R |
| Ângulo polar nas cônicas, nΔλ | γ | θ | θ (só no código) |
| Distância angular ao centro (azimutais) | δ | c | c (só no código) |
| Ângulo auxiliar da projeção de Mollweide | τ | θ | θ (só no código) |

No código, os nomes seguem a mesma notação: `mPhi` (m<sub>φ</sub>), `mLambda` (m<sub>λ</sub>),
`sigma` (σ), `varpi` (ϖ), `eps2` (ε²), `funcaoAutalica` (Q). Links antigos que usam a métrica `h`,
`k`, `p` ou `omega` continuam abrindo, já convertidos para a métrica nova.

## O que o simulador mostra

| Aba | Conteúdo |
|---|---|
| **Roteiro guiado** | Dez passos encadeados, do problema inicial ao Theorema Egregium; cada passo configura o simulador sozinho, oferece um atalho para a aba correspondente e traz exercícios de resposta autocorrigida. |
| **Mapa e Tissot** | Mapa-múndi na projeção escolhida, com graticulado, contornos costeiros, indicatrizes de Tissot em malha regular e campo de deformação colorido por m<sub>φ</sub>, m<sub>λ</sub>, σ, a ou ϖ. |
| **Lupa diferencial** | O elemento infinitesimal na superfície e sua imagem no plano, lado a lado e na mesma escala de desenho. |
| **Propriedades** | Semáforo de conformidade, equivalência e equidistância com resíduos numéricos, e perfis de m<sub>φ</sub>, m<sub>λ</sub>, σ e ϖ em função da latitude. |
| **Theorema Egregium** | Por que a deformação é matematicamente inevitável. |

O painel de leitura, sempre visível, traz e, f, g, E, F, G e a cadeia derivada para o ponto
selecionado, com as fórmulas em MathML e a substituição numérica logo abaixo.

## A matemática

### Na superfície de referência

Parametrizando o elipsoide por (φ, λ), o elemento linear é

```
ds² = e dφ² + 2f dφ dλ + g dλ²      com   e = M²,  f = 0,  g = N² cos²φ
```

sendo `M(φ) = a(1 − ε²)/(1 − ε² sen²φ)^{3/2}` o raio de curvatura da seção meridiana e
`N(φ) = a/(1 − ε² sen²φ)^{1/2}` o raio de curvatura da seção do primeiro vertical. `f = 0` traduz
a ortogonalidade entre meridianos e paralelos.

### No plano de projeção

Dadas as equações diretas `x = x(φ, λ)` e `y = y(φ, λ)`:

```
E = (∂x/∂φ)² + (∂y/∂φ)²
F = (∂x/∂φ)(∂x/∂λ) + (∂y/∂φ)(∂y/∂λ)
G = (∂x/∂λ)² + (∂y/∂λ)²
```

### A ponte entre as duas

```
m_φ = √E/√e                          fator de escala ao longo do meridiano
m_λ = √G/√g                          fator de escala ao longo do paralelo
cos θ′ = F/√(EG)                     ângulo entre as imagens do meridiano e do paralelo
σ = m_φ m_λ sen θ′ = √(EG − F²) / √(eg − f²)          fator de área
a ± b = √(m_φ² + m_λ² ± 2 m_φ m_λ sen θ′)             semieixos de Tissot
sen(ϖ/2) = (a − b)/(a + b)                            deformação angular máxima
```

E a classificação clássica, que é apenas uma condição algébrica sobre esses coeficientes:

| Propriedade | Condição sobre as QFG | Equivale a |
|---|---|---|
| Conforme | F = 0 e E/e = G/g | m<sub>φ</sub> = m<sub>λ</sub>, a = b, ϖ = 0 |
| Equivalente | √(EG − F²) = √(eg − f²) | σ = 1, a·b = 1 |
| Equidistante | existe direção com escala 1 | b ≤ 1 ≤ a |

## Como o núcleo foi construído

**Derivadas numéricas.** As quatro derivadas parciais são obtidas por diferenças centrais com
extrapolação de Richardson (`src/math/deriv.js`), com passo de 1e-4 rad, o mínimo empírico da soma
entre erro de truncamento e erro de arredondamento, verificado contra derivadas analíticas. Isso
torna o motor **agnóstico à projeção**: acrescentar uma nova projeção exige apenas suas equações
diretas, e todas as QFG passam a estar disponíveis.

**Indicatriz por decomposição em valores singulares.** Além das fórmulas fechadas de Snyder, os
semieixos a e b são obtidos como valores singulares do jacobiano no referencial local ortonormal
(norte, leste). Os vetores singulares fornecem, de graça, a orientação da elipse no plano e o
azimute da direção de máxima deformação. Os testes comparam os dois caminhos.

**Latitudes auxiliares.** As projeções conformes são construídas sobre a latitude conforme
φ<sub>C</sub> e as equivalentes sobre a latitude autálica φ<sub>A</sub> com o raio autálico
R<sub>A</sub>. Assim a propriedade vale exatamente também no elipsoide, e não apenas na esfera.

**Δλ sem normalização nas equações diretas.** Como as derivadas são numéricas, normalizar Δλ dentro
de `forward` criaria uma descontinuidade no antimeridiano e um jacobiano sem sentido ali. O ajuste
de intervalo acontece uma única vez, na entrada.

## Projeções disponíveis

| Classe | Projeção | Propriedade | Forma elipsoidal |
|---|---|---|---|
| Cilíndrica | Equidistante Cilíndrica (Plate Carrée) | equidistante | exata |
| Cilíndrica | Mercator | conforme | exata |
| Cilíndrica | Cilíndrica Equivalente de Lambert | equivalente | exata |
| Cilíndrica transversa | Transversa de Mercator (Gauss-Krüger / UTM) | conforme | série de Krüger |
| Cônica | Cônica Conforme de Lambert | conforme | exata |
| Cônica | Cônica Equivalente de Albers | equivalente | exata |
| Cônica | Cônica Equidistante | equidistante | exata |
| Azimutal | Estereográfica | conforme | via latitude conforme |
| Azimutal | Azimutal Equivalente de Lambert | equivalente | via latitude autálica |
| Azimutal | Azimutal Equidistante | equidistante | esfera local |
| Azimutal | Ortográfica | afilática | esfera local |
| Pseudocilíndrica | Sinusoidal | equivalente | exata |
| Pseudocilíndrica | Mollweide | equivalente | via esfera autálica |

As duas que recaem sobre a esfera de raio médio de Gauss avisam isso na interface.

Superfícies de referência: **GRS80/SIRGAS2000**, **WGS84** e **esfera autálica** (R<sub>A</sub> = 6 371 007,181 m).

## Estrutura do código

```
src/math/ellipsoid.js     superfícies, M, N, arco de meridiano, latitudes auxiliares
src/math/deriv.js         derivadas parciais numéricas
src/math/projections.js   registro de projeções (só as equações diretas)
src/math/gauss.js         e, f, g | E, F, G | m_φ, m_λ, θ′, a, b, ϖ, σ | SVD
src/math/properties.js    verificação das três propriedades, local e global
src/math/format.js        formatação numérica em português
src/ui/                   mapa, lupa, painel, gráficos, semáforo, roteiro, exportação
src/ui/simbolos.js        índices da notação (m_φ → m com φ subscrito) em HTML e SVG
src/content/              textos do roteiro, banco de exercícios e tabela de notação
test/                     testes do núcleo, do gabarito e da notação (node --test)
data/land-110m.json       contornos costeiros simplificados (Natural Earth)
```

## Permalink

Toda a configuração (projeção, superfície, parâmetros, ponto, aba e métrica) fica no endereço da
página. Configure a cena e use **Copiar o link desta configuração** para enviar aos alunos um
exercício já montado.

## Referências

- GAUSS, C. F. *Disquisitiones generales circa superficies curvas*. Göttingen, 1827.
- SNYDER, J. P. *Map Projections - A Working Manual*. USGS Professional Paper 1395, 1987.
- RICHARDUS, P.; ADLER, R. K. *Map Projections for Geodesists, Cartographers and Geographers*. North-Holland, 1972.
- DO CARMO, M. P. *Geometria Diferencial de Curvas e Superfícies*. SBM, 2005.
- IOGP. *Geomatics Guidance Note 7, part 2*, 2019 (série de Krüger, método 9807).
- TORGE, W.; MÜLLER, J. *Geodesy*. 4. ed. De Gruyter, 2012.
