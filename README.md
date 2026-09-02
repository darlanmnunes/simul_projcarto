<div align="center">

# 🗺️ Simuladores de Projeções Cartográficas

**Material didático e interativo da disciplina**, direto no navegador — sem instalar nada.

[![Licença MIT](https://img.shields.io/badge/licença-MIT-blue.svg)](LICENSE)
[![Node ≥ 20](https://img.shields.io/badge/node-%E2%89%A5%2020-339933?logo=node.js&logoColor=white)](package.json)
[![Publicado no GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-publicado-222?logo=github)](https://darlanmnunes.github.io/simul_projcarto/)
[![Sem build step](https://img.shields.io/badge/build%20step-nenhum-success)](#-princípios-do-repositório)

</div>

---

Este é o monorepo dos simuladores usados na disciplina de **Projeções Cartográficas**, do curso de
Engenharia de Agrimensura e Cartográfica. Cada simulador é uma página estática, feita para ser
aberta, lida e alterada por quem está aprendendo o conteúdo.

## 🧭 Simuladores

| Simulador | Assunto | Endereço |
|---|---|---|
| [`simul_qfg/`](simul_qfg/) | As três quantidades fundamentais de Gauss (E, F, G) e seu papel nas projeções | [`/simul_qfg/`](https://darlanmnunes.github.io/simul_projcarto/simul_qfg/) |

## 🎯 Princípios do repositório

- **📦 Sem etapa de compilação.** O que é publicado é o próprio código-fonte: HTML, CSS e
  JavaScript com módulos ES. Um aluno pode abrir o repositório, ler as fórmulas comentadas e
  alterá-las sem instalar nada.
- **🔌 Sem dependências de execução.** Nenhuma biblioteca de terceiros, nenhuma requisição de rede
  em tempo de uso. As fórmulas matemáticas usam MathML nativo; os gráficos e mapas são desenhados
  com SVG e canvas.
- **✅ Núcleo matemático testado.** As identidades analíticas conhecidas (h = k = sec φ na
  Mercator, p = 1 nas equivalentes, k = k₀ no meridiano central da Transversa de Mercator…) são
  verificadas automaticamente com o executor de testes do próprio Node.
- **🇧🇷 Português como língua da interface e do código.** Nomes de funções e variáveis em
  português, para que o código seja legível por quem está aprendendo o conteúdo.

## 🚀 Como rodar localmente

Não há instalação. Basta servir a pasta por HTTP — os módulos ES não carregam via `file://`:

```bash
python3 -m http.server 8080     # ou: npm run serve
# abra http://localhost:8080/
```

## 🧪 Testes

```bash
node --test          # ou: npm test
```

Requer **Node 20 ou superior**. Os testes cobrem `simul_qfg/src/math/` — elipsoide, derivadas,
projeções, quantidades fundamentais e formatação.

## ☁️ Publicação no GitHub Pages

O repositório inteiro é publicado pelo workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
a cada envio para `main`. Para ativar, uma única vez:

> **Settings → Pages → Build and deployment → Source: GitHub Actions**

O arquivo `.nojekyll` na raiz impede que o Jekyll ignore pastas iniciadas por `_`.

## 📁 Estrutura

```
index.html              vitrine dos simuladores
assets/css/site.css     tokens de cor e tipografia compartilhados
tools/build-land.mjs    script de manutenção: gera os contornos costeiros
simul_qfg/              primeiro simulador (ver o README de lá)
```

## ➕ Como acrescentar um novo simulador

1. Crie a subpasta `simul_<nome>/` com seu próprio `index.html`.
2. Reaproveite o núcleo matemático em `simul_qfg/src/math/` — ele não depende de nenhum elemento
   de interface e pode ser importado diretamente.
3. Acrescente um cartão na vitrine da raiz (`index.html`) e uma linha na tabela acima.
4. Ponha os testes em `simul_<nome>/test/*.test.js`; a CI os descobre sozinha.

## 📜 Licença

Código e conteúdo sob [licença MIT](LICENSE). Os contornos costeiros derivam do
[Natural Earth](https://www.naturalearthdata.com/), de domínio público.
