<p align="center">
  <img src="assets/identidade/eam_selo.png" alt="Selo da Engenharia de Agrimensura e Cartográfica da UFV" width="96">
</p>

<h1 align="center">Projeções Cartográficas em interação</h1>

<p align="center">
  Simuladores web de apoio às aulas teóricas e práticas da disciplina <b>EAM 431 - Projeções Cartográficas</b>
  do curso de graduação em Engenharia de Agrimensura e Cartográfica | Universidade Federal de Viçosa (UFV) |
  Prof. Dr. Darlan Miranda Nunes
</p>

<p align="center">
  <a href="https://darlanmnunes.github.io/simul_projcarto/"><b>Abrir no navegador</b></a> |
  <a href="#conteúdo">Simuladores</a> |
  <a href="#como-usar">Como usar</a> |
  <a href="#como-citar">Como citar</a> |
  <a href="https://github.com/darlanmnunes/simul_projcarto/releases">Versões</a>
</p>

<p align="center">
  <a href="https://github.com/darlanmnunes/simul_projcarto/releases/latest"><img alt="Versão" src="https://img.shields.io/github/v/release/darlanmnunes/simul_projcarto?label=vers%C3%A3o&color=1F3864"></a>
  <a href="https://darlanmnunes.github.io/simul_projcarto/"><img alt="Simuladores no navegador" src="https://img.shields.io/badge/simuladores-no%20navegador-8C1A1D"></a>
  <img alt="1 simulador, 13 projeções" src="https://img.shields.io/badge/simuladores-1%20%7C%2013%20proje%C3%A7%C3%B5es-C9A227">
  <a href="https://doi.org/10.5281/zenodo.24588619"><img alt="DOI 10.5281/zenodo.24588619" src="https://img.shields.io/badge/DOI-10.5281%2Fzenodo.24588619-0F6FB6"></a>
  <img alt="Licenças: MIT (código) e CC BY-NC 4.0 (conteúdo)" src="https://img.shields.io/badge/licen%C3%A7as-MIT%20%2B%20CC%20BY--NC%204.0-56607A">
</p>

---

## Sobre

Este repositório reúne os simuladores web usados nas aulas da EAM 431. Cada simulador é uma página
que abre no navegador, no computador ou no celular, e refaz os cálculos da aula enquanto o aluno
muda a projeção, a superfície de referência e o ponto analisado.

Três princípios guiam todos os simuladores:

- **Notação da disciplina.** Os símbolos são os das aulas e do material da EAM 431: e, f, g na
  superfície de referência e E, F, G no plano; m<sub>φ</sub> e m<sub>λ</sub> para os fatores de
  escala, σ para o fator de área e ϖ para a deformação angular máxima. Quem consulta Snyder (1987)
  ou as saídas do PROJ encontra, em cada simulador, a tabela de correspondência com aquela notação.
- **Código aberto à leitura.** O que está publicado é o próprio código-fonte, em HTML, CSS e
  JavaScript, sem etapa de compilação e sem bibliotecas de terceiros. As fórmulas estão comentadas
  e podem ser lidas e alteradas por quem está aprendendo o conteúdo.
- **Núcleo conferido.** As identidades analíticas conhecidas (m<sub>φ</sub> = m<sub>λ</sub> = sec φ
  na Mercator esférica, σ = 1 nas equivalentes, m<sub>λ</sub> = k₀ no meridiano central da
  Transversa de Mercator) e o gabarito dos exercícios são verificados por testes automáticos a cada
  atualização.

Material relacionado, em repositórios próprios: os notebooks das aulas,
[Projeções Cartográficas em código](https://github.com/darlanmnunes/map-projections-notebooks)
([DOI 10.5281/zenodo.24586031](https://doi.org/10.5281/zenodo.24586031)), e os vídeos animados,
[Projeções Cartográficas em movimento](https://github.com/darlanmnunes/map-projections-repo)
([DOI 10.5281/zenodo.24574295](https://doi.org/10.5281/zenodo.24574295)).

## Conteúdo

| Simulador | Tema | Recursos | Abrir | Documentação |
|---|---|---|---|---|
| `simul_qfg` | As três quantidades fundamentais de Gauss e seu papel nas projeções | 13 projeções, GRS80, WGS84 e esfera, indicatriz de Tissot, roteiro em 10 passos com exercícios | [abrir](https://darlanmnunes.github.io/simul_projcarto/simul_qfg/) | [README](simul_qfg/README.md) |

Em preparação: `simul_distorcoes` (coeficientes de deformação linear, angular e de área, matriz de
transformação e jacobiano) e `simul_utm` (problemas direto e inverso no UTM, com os parâmetros de
cálculo e a geodésica).

## Estrutura

```mermaid
flowchart LR
    R["Repositório<br/><i>simul_projcarto</i>"] --> S["simul_qfg/<br/><i>um simulador por pasta</i>"]
    S --> M["src/math/<br/><i>fórmulas da aula</i>"]
    S --> U["src/ui/ e src/content/<br/><i>interface, roteiro e exercícios</i>"]
    M --> T["test/<br/><i>node --test</i>"]
    D["Dados abertos<br/><i>Natural Earth</i>"] -.-> S
    T --> W["Página<br/><i>GitHub Pages</i>"]
    U --> W
```

1. **Um simulador por pasta.** Cada simulador fica em `simul_<tema>/`, com o próprio `index.html`
   e um `README.md` que descreve as abas, a matemática e a notação.
2. **Fórmulas da aula.** O núcleo matemático (`src/math/`) não depende da interface e pode ser
   importado pelos próximos simuladores: superfícies de referência, derivadas numéricas, projeções,
   QFG e verificação das propriedades.
3. **Interface, roteiro e exercícios.** `src/ui/` desenha o mapa, a lupa, os gráficos e o painel de
   leitura; `src/content/` guarda os textos do roteiro, os exercícios e a tabela de notação.
4. **Testes.** `test/` confere as identidades analíticas, o gabarito dos exercícios e a notação dos
   textos com o executor de testes do próprio Node.
5. **Dados abertos.** Os contornos costeiros, simplificados a partir do Natural Earth (domínio
   público), ficam em `simul_qfg/data/`; o script `tools/build-land.mjs` os gera.
6. **Página.** A cada envio para `main`, os testes rodam e, se passarem, o repositório é publicado
   em <https://darlanmnunes.github.io/simul_projcarto/>.

## Como usar

No navegador, sem instalar nada: abra <https://darlanmnunes.github.io/simul_projcarto/> e escolha o
simulador. No `simul_qfg`, comece pela aba **Roteiro guiado**: cada passo configura o simulador
sozinho e termina com exercícios corrigidos na hora. O botão **Copiar o link desta configuração**
gera um endereço que abre exatamente a mesma cena, útil para enviar um exercício montado.

No computador, para ler e alterar o código:

```bash
git clone https://github.com/darlanmnunes/simul_projcarto.git
cd simul_projcarto
python3 -m http.server 8080     # ou: npm run serve
# abra http://localhost:8080/
```

Os módulos JavaScript não carregam por `file://`, por isso é preciso servir a pasta por HTTP. Para
rodar os testes, com Node 20 ou mais recente: `node --test` (ou `npm test`).

A fonte Arimo vem do Google Fonts; sem internet, a página usa Arial e continua funcionando.

## Como citar

> Nunes, D. M. (2026). *Projeções Cartográficas em interação: simuladores web de apoio às aulas
> teóricas e práticas da disciplina EAM 431 - Projeções Cartográficas (UFV)* (versão 1.0.0)
> [Software]. Zenodo. https://doi.org/10.5281/zenodo.24588619

O DOI acima (10.5281/zenodo.24588619) reúne todas as versões e leva sempre à mais recente. Para citar
exatamente a versão 1.0.0, use https://doi.org/10.5281/zenodo.24588620. O GitHub também gera a citação a partir do arquivo [`CITATION.cff`](CITATION.cff) (botão "Cite
this repository").

## Autor

Prof. Dr. Darlan Miranda Nunes ([ORCID 0000-0001-5566-7919](https://orcid.org/0000-0001-5566-7919))  
Setor de Engenharia de Agrimensura e Cartográfica  
Departamento de Engenharia Civil  
Universidade Federal de Viçosa (UFV)

## Licença

- Código (HTML, CSS, JavaScript, testes, scripts e workflows): [MIT](LICENSE).
- Conteúdo didático (textos dos roteiros e dos exercícios em `src/content/`, READMEs e textos
  explicativos das páginas): [CC BY-NC 4.0](LICENSE-CONTEUDO).
- Dados de terceiros (Natural Earth) e logotipos institucionais (UFV, EAM) ficam fora dessas
  licenças; detalhes em [NOTICE](NOTICE).

<p align="center">
  <img src="assets/identidade/ufv.png" alt="Universidade Federal de Viçosa" height="48">
  &nbsp;&nbsp;
  <img src="assets/identidade/eam_nome.png" alt="EAM, Engenharia de Agrimensura e Cartográfica" height="48">
</p>
