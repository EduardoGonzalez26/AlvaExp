# SEO — Alva Expansion

Estado: 2026-11-30. Aplica al sitio bilingüe (EN en `/`, ES en `/es`).
La indexación sigue cerrada hasta completar `docs/launch-checklist.md`:
`SITE_INDEXABLE=true` habilita robots, sitemap, metadata indexable y quita
`X-Robots-Tag`. Start a Conversation permanece `noindex` hasta publicar el
Aviso de Privacidad y configurar el correo real.

## Implementado

- Títulos y descripciones reescritos con la intención principal de cada página
  (ES/EN). Home apunta a expansión de negocios; Why Latin America a entrada al
  mercado; How We Work a validación y ejecución; About a socio/consultoría.
- JSON-LD por página, sin datos inventados (sin dirección, reseñas ni clientes):
  - `Organization` + `WebSite` en el layout (una vez por página), con
    `areaServed` (LatAm + 17 países), `knowsAbout`, equipo y `ContactPoint`.
  - `WebPage` en Home, How We Work, Why Latin America y About.
  - `BreadcrumbList` en las páginas interiores.
  - `Service` + `OfferCatalog` en Home (los seis servicios del método).
  - `FAQPage` en How We Work con las 10 preguntas publicadas.
- FAQs nuevas (ES/EN): empresas de EE. UU. a México/LatAm, alcance de la
  validación de mercado y sectores (industrial, software/SaaS, retail/ecommerce).
- Canonical, hreflang `en`/`es`/`x-default` (EN) y trailing slash ya existían y
  se mantienen como única fuente en `src/lib/seo.ts`.
- Copy: se añadió "estrategia de entrada al mercado" en Why Latin America y
  "expansión de negocios en América Latina" en el lead de Home.

## Mapa de keywords (50)

| # | Keyword | Página | Dónde se cubre |
|---|---|---|---|
| 1 | expansión de negocios en América Latina | Home | title, description, H1/lead |
| 2 | cómo entrar al mercado de América Latina | Why Latin America | title |
| 3 | consultoría de expansión comercial en Latinoamérica | About | title, description |
| 4 | estrategia de entrada al mercado en América Latina | Why Latin America | description, copy, Service |
| 5 | abrir operaciones en América Latina | How We Work | Local Build, FAQ |
| 6 | validación de mercado en América Latina | How We Work | title, FAQ, Service |
| 7 | validar demanda en nuevos mercados | How We Work | FAQ, copy |
| 8 | estudio de mercado para expansión en Latinoamérica | Why Latin America | description, region scale |
| 9 | análisis de viabilidad comercial en América Latina | How We Work | FAQ de validación |
| 10 | probar encaje de producto en América Latina | How We Work | FAQ de validación |
| 11 | desarrollo de canales comerciales en Latinoamérica | How We Work | description, Service |
| 12 | búsqueda de socios y distribuidores en América Latina | How We Work | fases, FAQ |
| 13 | ejecución local para empresas extranjeras en Latinoamérica | How We Work | title, description |
| 14 | escalar un negocio en América Latina | How We Work | fase Scale |
| 15 | construir presencia local en Latinoamérica | How We Work | fase Build |
| 16 | expansión internacional para startups en Latinoamérica | Home | copy de visión compartida |
| 17 | soft landing para empresas en América Latina | How We Work | description, Service |
| 18 | expansión de empresas industriales en Latinoamérica | How We Work | FAQ de sectores |
| 19 | expansión de software y SaaS en Latinoamérica | How We Work | FAQ de sectores |
| 20 | expansión de retail y ecommerce en Latinoamérica | How We Work | FAQ de sectores |
| 21 | expandir negocio de Estados Unidos a México y Latinoamérica | Home / How We Work | hero, FAQ EE. UU. |
| 22 | entrar al mercado de México desde Estados Unidos | How We Work | FAQ EE. UU. |
| 23 | expansión comercial en México y Latinoamérica | How We Work | FAQ EE. UU. |
| 24 | oportunidades de inversión y expansión en América Latina | Why Latin America | sección de inversión |
| 25 | socio de expansión comercial en Latinoamérica | About | title |
| 26 | business expansion in Latin America | Home | title |
| 27 | market entry strategy Latin America | Why Latin America | title |
| 28 | Latin America expansion partner | About | title |
| 29 | entering the Latin American market | Why Latin America | copy |
| 30 | expanding into Latin America | Home | description, copy |
| 31 | market validation in Latin America | How We Work | title, FAQ |
| 32 | demand validation for new markets | How We Work | FAQ |
| 33 | Latin America go to market validation | How We Work | Service, FAQ |
| 34 | commercial feasibility study Latin America | How We Work | FAQ de validación |
| 35 | testing product market fit in Latin America | How We Work | FAQ de validación |
| 36 | go to market execution Latin America | How We Work | title, description |
| 37 | channel development in Latin America | How We Work | description, Service |
| 38 | finding local partners and distributors in Latin America | How We Work | fases, FAQ |
| 39 | building local operations in Latin America | How We Work | fase Build |
| 40 | scaling business operations in Latin America | How We Work | fase Scale |
| 41 | startup expansion into Latin America | Home | copy de visión compartida |
| 42 | B2B expansion in Latin America | Home | Why partner |
| 43 | software and SaaS expansion in Latin America | Why Latin America | ejemplos |
| 44 | industrial market entry Latin America | Why Latin America | ejemplos |
| 45 | retail and ecommerce expansion Latin America | Why Latin America | ejemplos, About |
| 46 | US to Latin America business expansion | Home | Organization schema, hero |
| 47 | entering the Mexican market from the US | How We Work | FAQ EE. UU. |
| 48 | Mexico and Latin America commercial expansion | How We Work | FAQ EE. UU. |
| 49 | Latin America growth advisory | About | description, copy |
| 50 | on the ground expansion leadership Latin America | About / Home | working, Why partner |

Regla: las keywords se cubren con copy real y schema, nunca con meta keywords
ni listas repetidas. Una keyword por intención; no se fuerza en todas las páginas.

## Recomendaciones (siguiente fase)

1. **Hub de contenidos** (mayor retorno a medio plazo). Publicar en `/insights`
   (ES/EN) con copy aprobado, autor del equipo, FAQ y enlaces internos:
   - Cómo entrar al mercado de México desde Estados Unidos.
   - Soft landing en Latinoamérica: qué es y cuándo conviene.
   - Validación de mercado en Latinoamérica: probar demanda antes de invertir.
   - SaaS y software en Latinoamérica: guía de entrada por mercado.
   - Expansión industrial en Latinoamérica: compradores y canales.
   - Retail y ecommerce en México y Latinoamérica: socios y canales.
   - Cómo elegir socios y distribuidores en América Latina.
   - Abrir operaciones en América Latina: talento, legales y operación.
2. **Search Console y Bing Webmaster Tools**: verificar dominio, enviar sitemap
   tras el lanzamiento, revisar consultas/páginas y corregir cobertura.
3. **Entidad y autoridad**: página de LinkedIn de Alva, perfiles de los socios
   (cuando haya aprobación), caso de Webi, cámaras y aceleradoras de la región,
   notas de prensa. Nada de enlaces comprados.
4. **Reseñas**: solo cuando existan clientes reales y aprobación escrita;
   entonces añadir `Review`/`AggregateRating` sin inflar cifras.
5. **Analítica y conversión**: GA4 o Plausible con consentimiento; eventos
   `cta_click`, `form_start`, `form_submit`. Medir antes/después.
6. **Rendimiento**: vigilar Core Web Vitals en móvil; el sitio es estático, así
   que el riesgo está en imágenes y fuentes. Lighthouse ≥ 95 en SEO.
7. **No hacer**: keyword stuffing, páginas puerta por ciudad, texto oculto,
   reseñas falsas, comprar enlaces.

## Medición

KPIs: impresiones y clics por keyword mapeada, posición media, sesiones
orgánicas, formularios enviados y citas. Línea base con Search Console al
indexar; revisión mensual y poda de keywords sin impresiones tras 90 días.
