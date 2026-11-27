/**
 * Roteiro guiado: a sequência que leva da primeira forma fundamental até a
 * classificação das projeções. Cada passo configura o simulador sozinho, para
 * que o aluno chegue à visualização já no estado certo.
 */

export const PASSOS = [
  {
    id: 'problema',
    titulo: 'O problema: a Terra não cabe no plano',
    aba: 'mapa',
    estado: {
      projecao: 'ortografica',
      superficie: 'GRS80',
      params: { lon0: -50, lat0: -10 },
      lat: -15.79,
      lon: -47.88,
      mostrarTissot: true,
      mostrarCampo: false,
      passoTissot: 20,
    },
    texto: `
      <p>
        Projetar é estabelecer uma correspondência entre os pontos da superfície de referência
        (aqui, o elipsoide GRS80) e os pontos de um plano. O que se vê ao lado é a Terra
        como seria vista do espaço, e sobre ela uma malha de pequenas elipses.
      </p>
      <p>
        Cada elipse é a imagem de um círculo infinitesimal traçado sobre o elipsoide. Perto do
        centro do mapa elas ainda parecem círculos; longe dele, achatam-se e encolhem. Essa
        deformação não é defeito de construção: <strong>é inevitável</strong>, e ao longo deste
        roteiro veremos exatamente por quê e como medi-la.
      </p>
      <p>
        A ferramenta para isso são três números: e, f e g, as quantidades fundamentais de Gauss.
      </p>`,
  },

  {
    id: 'primeira-forma',
    titulo: 'A primeira forma fundamental',
    aba: 'lupa',
    estado: {
      projecao: 'equidistante_cilindrica',
      superficie: 'GRS80',
      params: { lon0: -45, lat1: 0 },
      lat: -15.79,
      lon: -47.88,
    },
    texto: `
      <p>
        Tome um ponto do elipsoide e caminhe um trecho infinitesimal, com incrementos dφ na
        latitude e dλ na longitude. O comprimento desse trecho é dado pela
        <strong>primeira forma fundamental</strong>:
      </p>
      <math display="block">
        <mrow><msup><mi>ds</mi><mn>2</mn></msup><mo>=</mo><mi>e</mi><msup><mi>dφ</mi><mn>2</mn></msup>
        <mo>+</mo><mn>2</mn><mi>f</mi><mi>dφ</mi><mi>dλ</mi><mo>+</mo><mi>g</mi><msup><mi>dλ</mi><mn>2</mn></msup></mrow>
      </math>
      <p>
        Os coeficientes e, f e g são as três quantidades fundamentais de Gauss. No elipsoide
        parametrizado por (φ, λ) elas valem
        <strong>e = M²</strong>, <strong>f = 0</strong> e <strong>g = N²cos²φ</strong>,
        em que M é o raio de curvatura da seção meridiana e N a grande normal.
      </p>
      <p>
        Repare no painel da esquerda: o retângulo tem lados √e·dφ = M·dφ e √g·dλ = N·cos φ·dλ,
        e eles se cruzam em ângulo reto. <strong>É isso que f = 0 significa</strong>: meridianos e
        paralelos são ortogonais sobre o elipsoide. Mude a latitude e veja o lado horizontal
        encolher: é o paralelo se fechando na direção do polo.
      </p>`,
  },

  {
    id: 'plano',
    titulo: 'As mesmas três quantidades, agora no plano',
    aba: 'lupa',
    estado: {
      projecao: 'equidistante_cilindrica',
      superficie: 'GRS80',
      params: { lon0: -45, lat1: 0 },
      lat: 45,
      lon: -45,
    },
    texto: `
      <p>
        A projeção é um par de funções x = x(φ, λ) e y = y(φ, λ). Aplicando a mesma definição
        às curvas <em>já projetadas</em>, obtemos as quantidades fundamentais do plano:
      </p>
      <math display="block">
        <mrow><mi>E</mi><mo>=</mo>
          <msup><mrow><mo>(</mo><mfrac><mi>∂x</mi><mi>∂φ</mi></mfrac><mo>)</mo></mrow><mn>2</mn></msup>
          <mo>+</mo>
          <msup><mrow><mo>(</mo><mfrac><mi>∂y</mi><mi>∂φ</mi></mfrac><mo>)</mo></mrow><mn>2</mn></msup>
        </mrow>
      </math>
      <math display="block">
        <mrow><mi>F</mi><mo>=</mo>
          <mfrac><mi>∂x</mi><mi>∂φ</mi></mfrac><mfrac><mi>∂x</mi><mi>∂λ</mi></mfrac>
          <mo>+</mo>
          <mfrac><mi>∂y</mi><mi>∂φ</mi></mfrac><mfrac><mi>∂y</mi><mi>∂λ</mi></mfrac>
        </mrow>
      </math>
      <math display="block">
        <mrow><mi>G</mi><mo>=</mo>
          <msup><mrow><mo>(</mo><mfrac><mi>∂x</mi><mi>∂λ</mi></mfrac><mo>)</mo></mrow><mn>2</mn></msup>
          <mo>+</mo>
          <msup><mrow><mo>(</mo><mfrac><mi>∂y</mi><mi>∂λ</mi></mfrac><mo>)</mo></mrow><mn>2</mn></msup>
        </mrow>
      </math>
      <p>
        O simulador obtém as derivadas numericamente, o que significa que
        <strong>basta conhecer as equações diretas</strong> de uma projeção para extrair dela toda
        a informação métrica. Nada mais é necessário.
      </p>
      <p>
        No painel da direita está a imagem do elemento diferencial. Compare os dois painéis:
        eles estão desenhados na mesma escala, de modo que qualquer diferença de tamanho ou de
        forma entre eles <em>é</em> a deformação da projeção. Aqui, na Plate Carrée em 45° de
        latitude, o lado horizontal cresceu e o vertical não.
      </p>`,
  },

  {
    id: 'fatores-de-escala',
    titulo: 'm_φ e m_λ: comparando as duas métricas',
    aba: 'lupa',
    estado: {
      projecao: 'mercator',
      superficie: 'ESFERA',
      params: { lon0: 0, lat1: 0 },
      lat: 60,
      lon: 0,
    },
    texto: `
      <p>
        Comparar o plano com a superfície é dividir uma métrica pela outra. Ao longo do
        meridiano, o comprimento no mapa é √E·dφ e na superfície √e·dφ; a razão é o
        <strong>fator de escala no meridiano</strong>. O mesmo raciocínio ao longo do paralelo dá
        o fator de escala no paralelo:
      </p>
      <math display="block">
        <mrow><msub><mi>m</mi><mi>φ</mi></msub><mo>=</mo><mfrac><msqrt><mi>E</mi></msqrt><msqrt><mi>e</mi></msqrt></mfrac>
        <mo>&#x2003;</mo>
        <msub><mi>m</mi><mi>λ</mi></msub><mo>=</mo><mfrac><msqrt><mi>G</mi></msqrt><msqrt><mi>g</mi></msqrt></mfrac></mrow>
      </math>
      <p>
        Estamos agora na projeção de Mercator esférica, a 60° de latitude. Confira no painel de
        leitura: m_φ = m_λ = 2, exatamente sec 60°. Tudo aqui é o dobro do tamanho real, e a área,
        quatro vezes maior.
      </p>
      <p>
        Vale a pena percorrer a latitude com o controle φ e observar m_φ e m_λ subindo juntos.
        Em uma projeção conforme eles são sempre iguais; guarde isso.
      </p>`,
  },

  {
    id: 'theta',
    titulo: 'θ′ e o papel de F',
    aba: 'lupa',
    estado: {
      projecao: 'sinusoidal',
      superficie: 'GRS80',
      params: { lon0: 0 },
      lat: 45,
      lon: 100,
    },
    texto: `
      <p>
        Sobre o elipsoide, f = 0 garantia o ângulo reto entre meridiano e paralelo. No plano,
        nada obriga F a se anular. O ângulo θ′ entre as imagens das duas curvas sai de
      </p>
      <math display="block">
        <mrow><mi>cos</mi><mi>θ′</mi><mo>=</mo>
        <mfrac><mi>F</mi><msqrt><mrow><mi>E</mi><mi>G</mi></mrow></msqrt></mfrac></mrow>
      </math>
      <p>
        Nesta projeção Sinusoidal, longe do meridiano central, o retângulo virou um
        paralelogramo visivelmente inclinado: <strong>F ≠ 0</strong>, e o graticulado deixou de ser
        ortogonal. Aproxime-se do meridiano central reduzindo λ e veja o paralelogramo se
        endireitar até virar retângulo.
      </p>
      <p>
        Quando F = 0, a projeção mantém a ortogonalidade do graticulado; se, além disso,
        m_φ = m_λ, ela é conforme. As duas condições juntas são a definição de conformidade.
      </p>`,
  },

  {
    id: 'tissot',
    titulo: 'A indicatriz de Tissot',
    aba: 'mapa',
    estado: {
      projecao: 'cilindrica_equivalente',
      superficie: 'GRS80',
      params: { lon0: 0, lat1: 30 },
      lat: 60,
      lon: 0,
      mostrarTissot: true,
      mostrarCampo: false,
      passoTissot: 20,
    },
    texto: `
      <p>
        m_φ e m_λ descrevem duas direções apenas. Para saber o que acontece em <em>todas</em> as
        direções, projeta-se um círculo infinitesimal: sua imagem é sempre uma elipse, a
        <strong>indicatriz de Tissot</strong>. Seus semieixos a e b são as escalas máxima e mínima,
        e saem de m_φ, m_λ e θ′:
      </p>
      <math display="block">
        <mrow><mi>a</mi><mo>±</mo><mi>b</mi><mo>=</mo><msqrt><mrow><msup><msub><mi>m</mi><mi>φ</mi></msub><mn>2</mn></msup><mo>+</mo>
        <msup><msub><mi>m</mi><mi>λ</mi></msub><mn>2</mn></msup><mo>±</mo><mn>2</mn><msub><mi>m</mi><mi>φ</mi></msub><msub><mi>m</mi><mi>λ</mi></msub>
        <mi>sen</mi><mi>θ′</mi></mrow></msqrt></mrow>
      </math>
      <p>
        Com o sinal de cima sai a soma a + b; com o de baixo, a diferença a − b. Somando e
        subtraindo as duas, obtêm-se a e b.
      </p>
      <p>
        No mapa, cada elipse azul é uma indicatriz; a vermelha marca o ponto selecionado. Esta é
        a Cilíndrica Equivalente de Lambert: repare que as elipses <strong>mudam de forma mas não
        de área</strong>: esticam-se na horizontal e achatam-se na vertical na mesma medida.
      </p>
      <p>
        Troque para Mercator e compare: lá as indicatrizes continuam círculos, mas crescem
        descontroladamente. São duas maneiras opostas de gastar o mesmo orçamento de deformação.
      </p>`,
  },

  {
    id: 'varpi-sigma',
    titulo: 'ϖ e σ: as duas contas finais',
    aba: 'mapa',
    estado: {
      projecao: 'mercator',
      superficie: 'GRS80',
      params: { lon0: 0, lat1: 0 },
      lat: 45,
      lon: 0,
      mostrarCampo: true,
      metrica: 'sigma',
      mostrarTissot: false,
    },
    texto: `
      <p>
        Duas grandezas resumem a indicatriz. O <strong>fator de área</strong> é o produto dos
        semieixos, e coincide com a razão entre os discriminantes das duas formas fundamentais:
      </p>
      <math display="block">
        <mrow><mi>σ</mi><mo>=</mo><mi>a</mi><mi>b</mi><mo>=</mo><msub><mi>m</mi><mi>φ</mi></msub><msub><mi>m</mi><mi>λ</mi></msub><mi>sen</mi><mi>θ′</mi>
        <mo>=</mo><mfrac>
          <msqrt><mrow><mi>E</mi><mi>G</mi><mo>&#x2212;</mo><msup><mi>F</mi><mn>2</mn></msup></mrow></msqrt>
          <msqrt><mrow><mi>e</mi><mi>g</mi><mo>&#x2212;</mo><msup><mi>f</mi><mn>2</mn></msup></mrow></msqrt>
        </mfrac></mrow>
      </math>
      <p>
        E a <strong>deformação angular máxima</strong> mede o quanto um ângulo lido no mapa pode
        diferir do ângulo real: sen(ϖ/2) = (a − b)/(a + b).
      </p>
      <p>
        O mapa está colorido pelo fator de área da projeção de Mercator. O azul indica áreas
        reduzidas, o vermelho áreas ampliadas, e o cinza o valor verdadeiro. Troque a métrica
        para ϖ e veja o mapa ficar todo neutro: em uma projeção conforme, ϖ = 0 em toda parte.
      </p>`,
  },

  {
    id: 'propriedades',
    titulo: 'As três propriedades especiais',
    aba: 'propriedades',
    estado: {
      projecao: 'conica_equivalente_albers',
      superficie: 'GRS80',
      params: { lon0: -54, lat0: -15, lat1: -5, lat2: -35 },
      lat: -15,
      lon: -54,
    },
    texto: `
      <p>
        Toda a classificação das projeções é uma condição algébrica sobre as quantidades
        fundamentais, não uma descrição vaga:
      </p>
      <ul class="lista-propriedades">
        <li><strong>Conforme:</strong> F = 0 e E/e = G/g, o que equivale a m_φ = m_λ, a = b e ϖ = 0.</li>
        <li><strong>Equivalente:</strong> √(EG − F²) = √(eg − f²), o que equivale a σ = 1.</li>
        <li><strong>Equidistante:</strong> existe direção com escala 1, o que equivale a b ≤ 1 ≤ a.</li>
      </ul>
      <p>
        A projeção configurada é a Cônica Equivalente de Albers com paralelos padrão em 5°S e
        35°S, a mesma família usada em mapeamento temático do território brasileiro. O
        semáforo confirma a equivalência com resíduo nulo e recusa a conformidade.
      </p>
      <p>
        Percorra as projeções do seletor e observe: <strong>nunca dois semáforos acendem juntos</strong>.
        O último passo do roteiro explica por que isso é impossível.
      </p>`,
  },

  {
    id: 'escolher',
    titulo: 'Escolher a projeção é escolher o que perder',
    aba: 'mapa',
    estado: {
      projecao: 'transversa_mercator',
      superficie: 'GRS80',
      params: { lon0: -45, lat0: 0, k0: 0.9996 },
      lat: -20,
      lon: -45,
      mostrarCampo: true,
      metrica: 'mLambda',
      mostrarTissot: false,
    },
    texto: `
      <p>
        A Transversa de Mercator com k₀ = 0,9996 é a base do sistema UTM, e o exemplo mais
        próximo da prática de quem trabalha com levantamentos. Ela é conforme: m_φ = m_λ e ϖ = 0 em
        todos os pontos, o que preserva a forma das figuras medidas em campo.
      </p>
      <p>
        O fator de escala vale exatamente 0,9996 sobre o meridiano central, isto é,
        <strong>−400 ppm</strong>, ou 40 cm de encolhimento a cada quilômetro medido, e cresce
        conforme se afasta dele, passando por 1 nas linhas de secância e ultrapassando 1 nas
        bordas do fuso. É esse comportamento que justifica dividir o mundo em fusos de 6°.
      </p>
      <p>
        Clique em pontos afastados do meridiano central e acompanhe m_λ no painel de leitura, em
        ppm. Em uma poligonal de vários quilômetros, esse número é a diferença entre a distância
        medida no terreno e a distância representada na carta.
      </p>`,
  },

  {
    id: 'egregium',
    titulo: 'Por que nada disso pode ser evitado',
    aba: 'egregium',
    estado: {
      projecao: 'azimutal_equidistante',
      superficie: 'GRS80',
      params: { lon0: -47.88, lat0: -15.79 },
      lat: -15.79,
      lon: -47.88,
    },
    texto: `
      <p>
        Chegamos ao fim pelo começo. Gauss demonstrou que a curvatura de uma superfície pode ser
        calculada exclusivamente a partir de e, f, g e de suas derivadas, sem sair da superfície.
        A curvatura é intrínseca, e duas superfícies só admitem correspondência isométrica se
        tiverem a mesma curvatura.
      </p>
      <p>
        O elipsoide tem K = 1/(MN) > 0; o plano tem K = 0. <strong>Nenhuma projeção pode preservar
        todas as distâncias.</strong> Não existe projeção perfeita a ser descoberta: existe apenas a
        escolha consciente do que preservar e a obrigação de saber medir o resto.
      </p>
      <p>
        Foi para isso que este simulador existe. As três quantidades fundamentais de Gauss são,
        ao mesmo tempo, o instrumento que mede a deformação e a prova de que ela é inevitável.
      </p>`,
  },
];
