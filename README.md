# Travel — Viagens

Site institucional e catálogo de experiências de viagem, construído com HTML, CSS e JavaScript puro. A interface apresenta a marca, permite explorar dez tours, buscar e filtrar experiências, montar um roteiro persistente e abrir uma página completa de detalhe com fotos, horários, mapa e comentários.

O projeto fala quatro idiomas — português, inglês, espanhol e francês — e foi desenhado para funcionar bem tanto em celular quanto em desktop, sem framework e sem etapa de build.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=flat-square&logo=greensock&logoColor=black)
![Idiomas](https://img.shields.io/badge/idiomas-4-1A1E18?style=flat-square)

---

## Visão geral

O Travel é uma vitrine completa de uma operadora de turismo. O visitante começa pela página inicial, conhece os diferenciais da marca e os tours em destaque, segue para o catálogo, compara experiências por categoria, duração, preço e avaliação, e abre a página de detalhe de cada tour.

Na página de detalhe é possível ver fotos, descrição, roteiro do dia, horários de saída, guia, ponto de encontro, mapa e comentários. O tour pode ser adicionado a um roteiro, que fica salvo no navegador e aparece no catálogo como uma barra flutuante. O fluxo termina em um CTA de reserva.

Duas páginas fecham a jornada: perguntas frequentes, com as dúvidas em um acordeão, e contato, com um formulário direto para a equipe. As duas reaproveitam a navbar e o rodapé da página inicial.

### Fluxo principal

1. A página inicial apresenta a marca, os diferenciais e os tours em destaque.
2. O catálogo permite buscar, filtrar, ordenar e comparar as experiências.
3. Cada card abre a página de detalhe do tour.
4. O detalhe permite adicionar ou remover a experiência do roteiro.
5. O catálogo mostra o roteiro salvo no dock e em uma folha arrastável.
6. O botão de reserva leva de volta ao bloco de reserva da página inicial.
7. A página de perguntas frequentes abre cada dúvida em um acordeão.
8. A página de contato envia uma mensagem para a equipe pelo formulário.

---

## O que foi construído

### Página inicial

Arquivo: `index.html`

- Hero editorial com imagem de fundo, título, subtítulo, CTA e botões de navegação.
- Seção de diferenciais com quatro benefícios da marca.
- Grade de tours em destaque com foto, avaliação, nome, preço e botão de ação.
- No mobile, a grade de tours vira um carrossel horizontal com medidor de progresso.
- Bloco “Aproveite sua viagem” com imagem de farol e parallax suave no scroll.
- Seção de blog com chamada editorial.
- Feed de artigos com cards de leitura, tempo estimado e tags.
- CTA final de reserva.
- Rodapé com grupos de links, seletor de idioma e redes sociais.
- Navbar responsiva com menu mobile acessível, fechamento por Escape, clique fora e retorno de foco.

### Catálogo

Arquivo: `catalogo/index.html`

O catálogo foi construído como um aplicativo mobile-first, com barra superior, busca, filtros, abas e navegação inferior.

- Top bar com logo, avatar de perfil, botão de notificações e indicador visual.
- Busca instantânea por título, destino, categoria e tags.
- Busca normalizada, sem diferenciar maiúsculas, minúsculas ou acentos.
- Filtros por categoria: natureza, aventura, praia, ilha e montanha.
- Filtros por duração: até 4h, 5–7h e 8h ou mais.
- Ordenação por recomendados, menor preço, melhor avaliação e tours mais curtos.
- Abas “Para você”, “Populares” e “Destaques”, cada uma com uma ordenação própria.
- Contagem de resultados e estado vazio com ação para limpar busca e filtros.
- Grid responsivo com duas colunas no celular, três no tablet e quatro no desktop.
- Cards com avaliação, duração, categoria, destino, preço por pessoa e seta indicativa de navegação.
- Dock de roteiro com quantidade de tours e valor total.
- Folha de roteiro arrastável, com remoção individual, limpeza completa e CTA de reserva.
- Atalho de teclado `/` ou `Ctrl/Cmd + K` para focar a busca.
- Painel de filtros em bottom sheet, com foco preso, Escape e retorno de foco.
- Navegação inferior fixa com Explorar, Mapa, Guia e Perfil.
- Seletor de idioma disponível no topo e no rodapé.

### Página de detalhe do tour

Arquivo: `catalogo/tour.html`

- Capa fotográfica com raio de 32px, botão de vidro para abrir as fotos, categoria, título, nota e destino.
- Três abas com estado selecionado preenchido: visão geral, imagens e comentários.
- Card de reserva com preço, horários de saída, guia, ponto de encontro e CTA.
- Botão para adicionar ou remover o tour do roteiro e lista de desejos local.
- Visão geral com descrição, fatos, mapa, melhores horários e meses, atividades, transporte e dicas.
- Cards de guia local e de tours próximos, calculados pelas coordenadas reais.
- Galeria em masonry com filtros de guias e viajantes, legendas de vidro, vídeos com duração, upload local de fotos e lightbox com teclado.
- Mapa real com tiles do Esri World Street Map.
- Arraste do mapa com inércia, zoom por pinça, roda do mouse, botões e teclado.
- Fallback visual e link externo quando os tiles não carregam.
- Comentários com nota média, distribuição de 5 a 1 estrelas, palavras-chave, ordenação e CTA de avaliação.
- Barra fixa de ação no mobile, exibida quando a capa sai da tela.
- Compartilhamento por Web Share API, com fallback para cópia do link.
- Estado de “tour não encontrado” com retorno ao catálogo.

### Perguntas frequentes

Arquivo: `faq.html`

- Navbar e rodapé idênticos aos da página inicial.
- Oito perguntas frequentes em acordeão nativo (`<details>`/`<summary>`).
- Apenas uma pergunta aberta por vez e ícone de mais que vira menos.
- Links do rodapé abrem a pergunta correspondente pelo hash.
- Conteúdo traduzido nos quatro idiomas.

### Contato

Arquivo: `contato.html`

- Mesma navbar e rodapé da página inicial, com o link “Contate-nos” ativo.
- Formulário com nome, e-mail e mensagem.
- Validação nativa dos campos obrigatórios.
- Confirmação local após o envio, já que a página não tem backend.
- Sem outras seções além do formulário.

### Idioma

Arquivos: `i18n.js`, `idiomas/pt.js`, `idiomas/en.js`, `idiomas/es.js`, `idiomas/fr.js`

- Quatro dicionários com a mesma estrutura de chaves.
- Troca de idioma em tempo real, sem recarregar a página.
- Persistência da escolha no navegador.
- Parâmetro `?lang=` nos links internos para manter o idioma entre páginas.
- Tradução de textos, atributos `alt`, `aria-label`, `placeholder` e meta tags.
- Formatação de preços por locale.
- Suporte a plurais.
- Links internos atualizados automaticamente quando o idioma muda.
- Fallback para português quando uma chave não existe.

---

## Stack

| Camada | Tecnologia | Uso no projeto |
| --- | --- | --- |
| Estrutura | HTML5 semântico | Páginas, landmarks, formulários, diálogos e templates |
| Estilo | CSS3 | Grid, Flexbox, custom properties, media queries e safe areas |
| Comportamento | JavaScript ES6+ | Estado, renderização, eventos, persistência e acessibilidade |
| Animação | GSAP 3 + ScrollTrigger | Entrada do hero, revelações no scroll, parallax e hover |
| Movimento tátil | Motor de springs próprio | Cards, abas, folhas e gestos de arraste |
| Idioma | Camada de i18n própria | Dicionários, plurais, moeda e troca em tempo real |
| Mapa | Web Mercator + tiles Esri | Mapa arrastável, zoom, pinça e teclado |
| Persistência | localStorage | Idioma e roteiro do usuário |
| Tipografia | Cina GEO | Fonte local em pesos 100 a 600 |
| Ícones | SVG | Conjuntos outline, preenchido e branco |

O projeto não usa framework, bundler, npm ou etapa de compilação. Os arquivos são servidos como estão.

---

## Decisões técnicas

### Uma fonte de dados para catálogo e detalhe

Os dez tours ficam em `catalogo/tours.js`, expostos como `window.TRAVEL_TOURS`. O catálogo e a página de detalhe leem a mesma base, o que evita duplicação de preço, coordenadas, fotos, horários, avaliações e metadados.

Os textos que mudam com o idioma ficam nos dicionários. A base de dados guarda apenas o que não se traduz: preço, coordenadas, imagens, duração em horas, ordem, nota, quantidade de avaliações e dados do guia.

### Camada de idioma independente

O `i18n.js` foi escrito para funcionar sem dependências e sem servidor. Ele traduz o DOM por atributos `data-i18n`, formata moeda e plurais, persiste a escolha e propaga o idioma pelos links internos.

O parâmetro `?lang=` existe porque, ao abrir o projeto diretamente por `file://`, alguns navegadores tratam cada arquivo como uma origem separada e não compartilham o `localStorage` entre páginas.

### Movimento com propósito

A página inicial usa GSAP para a entrada do hero, revelações no scroll e parallax leve. As superfícies que respondem ao toque — cards, abas, dock, folha de roteiro e painel de filtros — usam um motor de springs próprio, com resposta entre 0,3s e 0,4s, amortecimento 1.0 e 0.8 quando há momento no gesto.

As animações trabalham apenas com `transform` e `opacity`, começam do valor atual na tela e podem ser interrompidas. O projeto respeita `prefers-reduced-motion`, `prefers-reduced-transparency` e `prefers-contrast` de forma independente.

### Mapa sem biblioteca externa

O mapa da página de detalhe é uma implementação própria de Web Mercator. Ele carrega tiles de 256px do Esri World Street Map, mantém cache em memória, aceita arraste com inércia, pinça de dois dedos, zoom pela roda e controles de teclado.

Quando os tiles falham, o componente mostra um fallback com as coordenadas e um link para abrir o local no Apple Maps. Isso evita depender de uma biblioteca de mapas e mantém o controle visual alinhado ao restante da interface.

### Persistência tolerante a falhas

O roteiro é salvo em `localStorage` como uma lista de IDs. Ao carregar, o código valida o formato, descarta IDs que não existem mais e ignora erros de armazenamento, comuns em modo privado ou em restrições de `file://`.

### Acessibilidade desde a estrutura

Diálogos e folhas prendem o foco, fecham com Escape e devolvem o foco ao elemento que os abriu. Abas usam `role="tablist"`, `aria-selected` e navegação por setas, Home e End. Busca, filtros, roteiro e resultados usam regiões `aria-live` para anunciar mudanças.

### Melhoria progressiva

A página inicial funciona sem JavaScript para leitura e navegação básica. O catálogo depende de JavaScript para buscar, filtrar e montar o roteiro, e exibe uma mensagem clara dentro de `<noscript>` quando isso não é possível.

---

## Estrutura do projeto

```text
.
├── index.html                  # Página inicial
├── faq.html                    # Perguntas frequentes
├── contato.html                # Contato com formulário
├── style.css                   # Estilos base da página inicial
├── responsive.css              # Layout responsivo e preferências do usuário
├── idioma.css                  # Painel de idioma compartilhado
├── paginas.css                 # Estilos das páginas de FAQ e contato
├── i18n.js                     # Camada de tradução, moeda, plural e persistência
├── index.js                    # Menu, carrossel, progresso e animações da home
├── paginas.js                  # Menu, acordeão e formulário das páginas internas
├── idiomas/
│   ├── pt.js                   # Dicionário português
│   ├── en.js                   # Dicionário inglês
│   ├── es.js                   # Dicionário espanhol
│   └── fr.js                   # Dicionário francês
├── catalogo/
│   ├── index.html              # Catálogo de tours
│   ├── catalogo.css            # Estilos do catálogo
│   ├── catalogo.js             # Busca, filtros, abas, roteiro e gestos
│   ├── tours.js                # Base compartilhada dos dez tours
│   ├── tour.html               # Página de detalhe
│   ├── tour.css                # Estilos da página de detalhe
│   └── tour.js                 # Renderização, reserva, galeria e mapa
├── js/
│   ├── gsap.min.js             # GSAP local
│   └── ScrollTrigger.min.js    # ScrollTrigger local
├── Assets/
│   ├── Fonte/                  # Cina GEO em OTF
│   ├── Icons-Travel/           # Ícones outline, preenchidos e brancos
│   ├── logo.svg
│   ├── Profilepic.jpg
│   └── imagens dos tours, fundos e redes sociais
├── Reference/                  # Referências visuais usadas no desenho
├── .gitignore
└── README.md
```

---

## Como rodar

O projeto não precisa de instalação. Basta abrir `index.html` no navegador.

Para evitar restrições de `file://` e testar o compartilhamento de idioma e o `localStorage` entre páginas, rode um servidor local na raiz do projeto:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

---

## Dados dos tours

| Tour | Destino | Categoria | Duração | Preço | Nota |
| --- | --- | --- | --- | ---: | ---: |
| Você e a Natureza | Vale do Cerrado | Natureza | 6h | R$ 500 | 5.0 |
| Passeio de Jipe | Serra da Canastra | Aventura | Dia inteiro | R$ 1.000 | 4.9 |
| Passeio de Trilha | Chapada dos Veadeiros | Aventura | 5h | R$ 780 | 5.0 |
| Passeios de Praia | Litoral Norte | Praia | Dia inteiro | R$ 1.150 | 5.0 |
| Ilha Com Natureza Bonita | Fernando de Noronha | Ilha | 2 dias | R$ 1.480 | 4.8 |
| Caminhadas Nas Montanhas | Serra do Cipó | Montanha | 7h | R$ 690 | 4.9 |
| Farol ao Amanhecer | Costa do Descobrimento | Natureza | 3h | R$ 320 | 4.7 |
| Mar Aberto | Baía dos Golfinhos | Praia | 6h | R$ 940 | 4.8 |
| Litoral Selvagem | Praia do Espelho | Praia | Dia inteiro | R$ 1.260 | 4.9 |
| Clima No Travel | Pico da Bandeira | Montanha | 4h | R$ 450 | 4.6 |

Cada tour também carrega imagem de capa, coordenadas reais aproximadas, galeria, tags, nível de dificuldade, tamanho máximo do grupo, horários de saída, melhores horários e meses, transporte, dicas, dados do guia e comentários.

---

## Design system

### Cores

| Token | Valor | Uso |
| --- | --- | --- |
| Ink | `#1A1E18` | Texto principal e ícones |
| Paper | `#FFFFFF` | Fundo e superfícies |
| Wash | `#F4F4F4` | Fundos suaves |
| Line | `#D9D9D9` | Bordas e divisores |
| Ocean | `#0E3854` | Acento institucional |
| Bar | `#EDEDED` | Barra de busca do catálogo |
| Field | `#FEFEFE` | Campo de busca |
| Tab | `#E9F3FB` | Aba selecionada |
| Accent | `#D9DBCB` | Destaque de seleção: borda do card selecionado, selo e botão de ação |
| Red | `#FF0000` | Indicador de notificação |
| Muted | `#AAAAAA` / `#7B7E77` / `#5C5C5C` | Texto secundário |

### Tipografia

A fonte Cina GEO é carregada localmente em OTF, com pesos 100, 300, 400, 500 e 600. O fallback é `sans-serif`. A tipografia é usada para títulos editoriais, labels de interface, preços e textos de apoio.

### Raios e espaçamento

- Cards: `20px`
- Folhas e superfícies grandes: `28px`
- Barra de navegação: `30px`
- Pills e botões circulares: `999px`
- Gutters: `16px`, `20px` e `24px`
- Espaçamento entre seções: `64px` no mobile e `72px` em telas maiores

### Movimento

- Easing principal: `cubic-bezier(0.23, 1, 0.32, 1)`
- Feedback de pressão: `140ms`
- Durações do GSAP: `300ms` a `1s`
- Springs de toque: resposta de `0.3s` a `0.4s`
- Amortecimento: `1.0` padrão e `0.8` em gestos com momento
- Apenas `transform` e `opacity`

---

## Responsividade

O projeto tem três composições principais.

### Página inicial

- Até `1023px`: layout mobile com header sticky, menu em painel, carrossel horizontal e medidor de progresso.
- A partir de `1024px`: layout desktop com navbar completa e grade de tours.
- Entre `1024px` e `1439px`: ajustes intermediários de escala e espaçamento.
- A partir de `1440px`: composição completa de desktop.

### Catálogo

- Mobile-first, com largura de conteúdo confortável e navegação inferior fixa.
- `560px`: ajustes de respiro e tipografia.
- `720px`: transição para tablet, com três colunas e rodapé mais alto.
- `1100px`: quatro colunas e composição desktop centralizada.

### Página de detalhe

- Até `639px`: composição compacta, barra fixa de ação e mapa em largura total.
- De `640px` a `1023px`: tablet, com layout em duas colunas.
- A partir de `1024px`: desktop, com rail de reserva e conteúdo principal lado a lado.
- Até `379px`: ajustes extras para telas muito estreitas.

O viewport usa `viewport-fit=cover` e as folhas, barras e rodapés respeitam `env(safe-area-inset-*)` em aparelhos com notch.

---

## Acessibilidade

- Skip link para o conteúdo principal em todas as páginas.
- Landmarks semânticos: `header`, `nav`, `main`, `section` e `footer`.
- Hierarquia de títulos consistente.
- Foco visível e navegação completa por teclado.
- Foco preso em diálogos, folhas, painel de filtros e lightbox.
- Fechamento por Escape e retorno de foco ao elemento de origem.
- Abas com `role="tablist"`, `aria-selected`, setas, Home e End.
- Botões de filtro com `aria-pressed`.
- Regiões `aria-live` para anunciar resultados, roteiro e ações.
- Labels reais ou `sr-only` para campos e controles.
- Atalho de busca por `/` ou `Ctrl/Cmd + K`.
- Mapa operável por teclado, com controles de zoom e leitura de coordenadas.
- Contraste reforçado em `prefers-contrast: more`.
- Movimento reduzido em `prefers-reduced-motion: reduce`.
- Transparência reduzida em `prefers-reduced-transparency: reduce`.
- Efeitos de hover restritos a dispositivos com ponteiro fino.

---

## Performance

- Sem framework, bundler ou dependências de runtime além do GSAP local.
- CSS dividido por página para evitar estilos desnecessários.
- Imagens com `loading="lazy"` e `decoding="async"` fora da primeira dobra.
- Dimensões declaradas nas imagens para reduzir deslocamento de layout.
- Listeners de scroll passivos.
- Atualizações visuais agrupadas com `requestAnimationFrame`.
- Revelações com `IntersectionObserver`.
- Animações restritas a `transform` e `opacity`.
- Tiles do mapa carregados apenas na página de detalhe e mantidos em cache em memória.
- GSAP e ScrollTrigger carregados localmente, sem CDN.

---

## Internacionalização

A camada de idioma expõe uma API simples:

- `TravelI18n.t(chave, variaveis, fallback)` traduz uma string.
- `TravelI18n.plural(base, n, variaveis)` escolhe a forma plural.
- `TravelI18n.money(valor)` formata o preço no locale atual.
- `TravelI18n.apply(raiz)` traduz o DOM.
- `TravelI18n.setLang(codigo)` troca o idioma e persiste.
- `TravelI18n.onChange(fn)` avisa quando o idioma muda.

No HTML, os textos usam `data-i18n`; atributos usam `data-i18n-attr`; placeholders usam `data-i18n-placeholder`; meta tags usam `data-i18n-meta`.

O idioma é salvo em `localStorage` na chave `travel.idioma.v1` e também viaja em links internos com `?lang=`. Os quatro dicionários mantêm paridade de chaves, e qualquer chave ausente cai no texto em português.

---

## Persistência

| Chave | Conteúdo |
| --- | --- |
| `travel.idioma.v1` | Código do idioma escolhido (`pt`, `en`, `es` ou `fr`) |
| `travel.catalogo.roteiro.v1` | Lista JSON com os IDs dos tours no roteiro |
| `travel.catalogo.wishlist.v1` | Lista JSON com os IDs dos tours na lista de desejos |

O roteiro e a lista de desejos são validados ao carregar. IDs desconhecidos são descartados e falhas de armazenamento não quebram a interface.

---

## Compatibilidade

O projeto foi pensado para navegadores modernos com suporte a:

- CSS custom properties, Grid e Flexbox.
- Pointer Events.
- `IntersectionObserver`.
- `URLSearchParams`.
- `localStorage`.
- `prefers-reduced-motion`, `prefers-reduced-transparency` e `prefers-contrast`.
- Web Share API e Clipboard API, com fallback quando indisponíveis.

Navegadores muito antigos, como Internet Explorer, não são suportados.

---

## Próximos passos

- Integrar o fluxo de reserva a um backend real.
- Adicionar autenticação e área de perfil.
- Implementar pagamento e confirmação de reserva.
- Criar um CMS para cadastrar novos tours.
- Adicionar testes automatizados de fluxo e acessibilidade.
- Configurar integração contínua para validação de HTML, CSS e JavaScript.
- Transformar o catálogo em PWA com suporte offline.
- Adicionar analytics e métricas de conversão.
- Explorar um provedor de mapas com chave de API e camadas personalizadas.

---

## Autor

**Wendell Junio**

- GitHub: [@Wendelljca](https://github.com/Wendelljca)
- Repositório: [Wendelljca/viagens](https://github.com/Wendelljca/viagens)

Projeto de portfólio. Todos os direitos reservados.
