# Travel — Viagens

Site de viagens em HTML, CSS e JavaScript puro, com catálogo de 10 tours, página de detalhe, roteiro salvo no navegador e suporte a português, inglês, espanhol e francês. Responsivo, sem framework e sem build.

**Português** · [English](#english)

**Site publicado:** <https://wendelljca.github.io/viagens/>

## O que faz

- **Home:** Apresentação da marca, diferenciais, tours em destaque e chamada para reserva.
- **Catálogo:** Busca por nome/destino, filtros por categoria, duração e preço, ordenação e cards de tour.
- **Detalhe do tour:** Fotos, descrição, horários, guia, mapa e avaliações.
- **Roteiro:** Adicione tours e veja a lista salva no navegador (localStorage).
- **Idiomas:** troque entre PT/EN/ES/FR em tempo real.
- **FAQ e contato:** perguntas frequentes em acordeão e formulário de mensagem.

## Stack

HTML5, CSS3, JavaScript (ES6+), GSAP/ScrollTrigger para animações. Sem dependências de runtime além do GSAP local e sem etapa de build.

## Como rodar

Abra `index.html` no navegador. Para testar o idioma entre páginas, use um servidor local na raiz:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Estrutura

```text
index.html      Home
catalogo/       Catálogo, detalhe do tour e base de dados dos tours
faq.html        Perguntas frequentes
contato.html    Formulário de contato
idiomas/        Dicionários PT/EN/ES/FR
i18n.js         Troca de idioma
Assets/         Imagens, ícones e fonte
```

## Observações

- O formulário de contato é demonstrativo: confirma localmente, sem backend.
- O mapa usa tiles públicos do Esri; se não carregarem, mostra fallback com coordenadas.
- Projeto de portfólio de Wendell Junio — <https://github.com/Wendelljca>.

---

## English

Travel site in vanilla HTML, CSS and JavaScript with a catalog of 10 tours, detail page, saved itinerary and support for Portuguese, English, Spanish and French. Responsive, no framework and no build step.

**Live site:** <https://wendelljca.github.io/viagens/>

- Home with featured tours and booking CTA.
- Catalog with search, filters, sorting and tour cards.
- Tour detail with gallery, schedule, guide, map and reviews.
- Itinerary saved in localStorage.
- FAQ accordion and demo contact form.
- PT/EN/ES/FR switching in real time.

Run it by opening `index.html`, or serve the folder with `python3 -m http.server 8000`.
