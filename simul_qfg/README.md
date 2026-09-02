# 📐 simul_qfg — as três quantidades fundamentais de Gauss

[![Abrir o simulador](https://img.shields.io/badge/▶%20abrir%20o%20simulador-darlanmnunes.github.io-blue)](https://darlanmnunes.github.io/simul_projcarto/simul_qfg/)

Simulador interativo de **E, F e G**, os coeficientes da primeira forma fundamental, e de tudo o
que deles decorre no contexto das projeções cartográficas: fatores de escala, indicatriz de Tissot,
deformação angular e areal, e a classificação das projeções.

Abra `index.html` por meio de um servidor HTTP (ver o [README da raiz](../README.md)) ou acesse a
versão publicada em [`/simul_qfg/`](https://darlanmnunes.github.io/simul_projcarto/simul_qfg/).

## 🖥️ O que o simulador mostra

| Aba | Conteúdo |
|---|---|
| **Roteiro guiado** | Dez passos encadeados, do problema inicial ao Theorema Egregium; cada passo configura o simulador sozinho, oferece um atalho para a aba correspondente e traz exercícios de resposta autocorrigida. |
| **Mapa e Tissot** | Mapa-múndi na projeção escolhida, com graticulado, contornos costeiros, indicatrizes de Tissot em malha regular e campo de deformação colorido por h, k, p, a ou ω. |
| **Lupa diferencial** | O elemento infinitesimal na superfície e sua imagem no plano, lado a lado e na mesma escala de desenho. |
| **Propriedades** | Semáforo de conformidade, equivalência e equidistância com resíduos numéricos, e perfis de h, k, p e ω em função da latitude. |
| **Theorema Egregium** | Por que a deformação é matematicamente inevitável. |

O painel de leitura, sempre visível, traz E, F, G, E′, F′, G′ e a cadeia derivada para o ponto
selecionado, com as fórmulas em MathML e a substituição numérica logo abaixo.

## ∑ A matemática

### Na superfície de referência

Parametrizando o elipsoide por (φ, λ), o elemento linear é

```
ds² = E dφ² + 2F dφ dλ + G dλ²      com   E = M²,  F = 0,  G = N² cos²φ
```

sendo `M(φ) = a(1−e²)/(1−e²sen²φ)^{3/2}` o raio de curvatura da seção meridiana e
`N(φ) = a/(1−e²sen²φ)^{1/2}` a grande normal. `F = 0` traduz a ortogonalidade entre meridianos e
paralelos.

### No plano de projeção

Dadas as equações diretas `x = x(φ, λ)` e `y = y(φ, λ)`:

```
E′ = (∂x/∂φ)² + (∂y/∂φ)²
F′ = (∂x/∂φ)(∂x/∂λ) + (∂y/∂φ)(∂y/∂λ)
G′ = (∂x/∂λ)² + (∂y/∂λ)²
```

### A ponte entre as duas

```
h = √E′/√E                    escala ao longo do meridiano
k = √G′/√G                    escala ao longo do paralelo
cos θ′ = F′/√(E′G′)           ângulo entre as imagens do meridiano e do paralelo
p = h·k·sen θ′ = √(E′G′ − F′²) / √(EG − F²)          escala areal
a′ = √(h² + k² + 2hk sen θ′),  b′ = √(h² + k² − 2hk sen θ′)
a = (a′ + b′)/2,  b = (a′ − b′)/2                     semieixos de Tissot
sen(ω/2) = (a − b)/(a + b)                            deformação angular máxima
```

E a classificação clássica, que é apenas uma condição algébrica sobre esses coeficientes:

| Propriedade | Condição sobre as QFG | Equivale a |
|---|---|---|
| Conforme | F′ = 0 e E′/E = G′/G | h = k, a = b, ω = 0 |
| Equivalente | √(E′G′ − F′²) = √(EG − F²) | p = 1, a·b = 1 |
| Equidistante | existe direção com escala 1 | b ≤ 1 ≤ a |

## 🔧 Como o núcleo foi construído

**Derivadas numéricas.** As quatro derivadas parciais são obtidas por diferenças centrais com
extrapolação de Richardson (`src/math/deriv.js`), com passo de 1e-4 rad — o mínimo empírico da soma
entre erro de truncamento e erro de arredondamento, verificado contra derivadas analíticas. Isso
torna o motor **agnóstico à projeção**: acrescentar uma nova projeção exige apenas suas equações
diretas, e todas as QFG passam a estar disponíveis.

**Indicatriz por decomposição em valores singulares.** Além das fórmulas fechadas de Snyder, os
semieixos a e b são obtidos como valores singulares do jacobiano no referencial local ortonormal
(norte, leste). Os vetores singulares fornecem, de graça, a orientação da elipse no plano e o
azimute da direção de máxima deformação. Os testes comparam os dois caminhos.

**Latitudes auxiliares.** As projeções conformes são construídas sobre a latitude conforme χ(φ) e
as equivalentes sobre a latitude autálica β(φ) com o raio autálico R_q. Assim a propriedade vale
exatamente também no elipsoide, e não apenas na esfera.

**Δλ sem normalização nas equações diretas.** Como as derivadas são numéricas, normalizar Δλ dentro
de `forward` criaria uma descontinuidade no antimeridiano e um jacobiano sem sentido ali. O ajuste
de intervalo acontece uma única vez, na entrada.

## 🌐 Projeções disponíveis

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

Superfícies de referência: **GRS80/SIRGAS2000**, **WGS84** e **esfera autálica** (R = 6 371 007,181 m).

## 📁 Estrutura do código

```
src/math/ellipsoid.js     superfícies, M, N, arco de meridiano, latitudes auxiliares
src/math/deriv.js         derivadas parciais numéricas
src/math/projections.js   registro de projeções (só as equações diretas)
src/math/gauss.js         E, F, G · E′, F′, G′ · h, k, θ′, a, b, ω, p · SVD
src/math/properties.js    verificação das três propriedades, local e global
src/math/format.js        formatação numérica em português
src/ui/                   mapa, lupa, painel, gráficos, semáforo, roteiro, exportação
src/content/              textos do roteiro e banco de exercícios
test/                     testes do núcleo (node --test)
data/land-110m.json       contornos costeiros simplificados (Natural Earth)
```

## 🔗 Permalink

Toda a configuração — projeção, superfície, parâmetros, ponto, aba, métrica — é serializada no
hash do endereço. Configure a cena e use **Copiar o link desta configuração** para distribuir aos
alunos um exercício já montado.

## 📚 Referências

- GAUSS, C. F. *Disquisitiones generales circa superficies curvas*. Göttingen, 1827.
- SNYDER, J. P. *Map Projections — A Working Manual*. USGS Professional Paper 1395, 1987.
- RICHARDUS, P.; ADLER, R. K. *Map Projections for Geodesists, Cartographers and Geographers*. North-Holland, 1972.
- DO CARMO, M. P. *Geometria Diferencial de Curvas e Superfícies*. SBM, 2005.
- IOGP. *Geomatics Guidance Note 7, part 2*, 2019 (série de Krüger, método 9807).
- TORGE, W.; MÜLLER, J. *Geodesy*. 4. ed. De Gruyter, 2012.
