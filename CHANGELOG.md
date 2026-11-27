# Histórico de versões

As versões seguem o formato `MAIOR.MENOR.CORREÇÃO`. Cada versão publicada no GitHub recebe um DOI
próprio no Zenodo; o DOI de todas as versões aponta sempre para a mais recente.

## [1.0.0] - 2026-11-27

Primeira versão publicada, arquivada no Zenodo: DOI da versão 10.5281/zenodo.24588620; DOI de todas as versões
10.5281/zenodo.24588619.

### Conteúdo

- Simulador `simul_qfg`, das três quantidades fundamentais de Gauss: 13 projeções sobre o GRS80,
  o WGS84 e a esfera; abas Roteiro guiado (10 passos com exercícios autocorrigidos), Mapa e
  Tissot, Lupa diferencial, Propriedades e Theorema Egregium; painel de leitura com as fórmulas
  em MathML; exportação em CSV, PNG e SVG; configuração compartilhável pelo endereço.

### Notação da disciplina

- Símbolos trocados da notação de Snyder e do PROJ para a da EAM 431: QFG e, f, g na superfície
  de referência e E, F, G no plano (antes E, F, G e E′, F′, G′); m_φ e m_λ (antes h e k); σ
  (antes p); ϖ (antes ω, que passa a ser o ângulo entre as curvas paramétricas); ε, q, φ_A, φ_C,
  Q(φ) e R_A para a excentricidade e as latitudes auxiliares.
- Nomes no código acompanham a notação (`mPhi`, `mLambda`, `sigma`, `varpi`, `eps2`,
  `funcaoAutalica`). Links antigos com a métrica `h`, `k`, `p` ou `omega` continuam abrindo.
- Tabela de correspondência com Snyder (1987), PROJ e a versão anterior, no simulador e no
  README do `simul_qfg`; teste que barra o retorno da notação antiga nos textos.

### Infraestrutura

- Identidade visual da disciplina (fonte Arimo, cores e faixa superior dos notebooks e da galeria
  de vídeos) na página inicial e no simulador; paletas de dados e tema escuro mantidos.
- README no padrão dos repositórios da disciplina; `CITATION.cff`, `.zenodo.json`, licenças MIT
  (código) e CC BY-NC 4.0 (conteúdo), `NOTICE`.
