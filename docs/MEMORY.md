# MEMORY

## Estado (2026-11-26)
- Último commit: 32fbf62 "Pulido de UI: Hero, Backdrop, PageHero, logos webi".
- Cambios sin commit: src/components/ui/Emphasis.tsx, src/components/ui/PageHero.tsx, src/content/en.ts, src/content/es.ts.

## Box scroll selectivo (2026-11-27, sin commit)
- Antes: todas las fronteras del home hacían bisagra 3D. Después: solo Hero→01, 02→03, 03→04 y 06→CTA. 01→02, 04→05, 05→06 y CTA→footer quedan planas.
- Cómo: `hinges` en src/app/[locale]/page.tsx marca `data-box-out`/`data-box-in`; `boxScroll()` en src/lib/motion/animations.ts solo rota caras marcadas.
- Evidencia: typecheck, lint y 132 tests OK; build OK. Playwright (next start) desktop 1440 y mobile 390: rotaciones correctas, mobile sin transform, 0 errores de consola o red, 0 overflow, foco visible con Tab.
- Deuda: en 04→05 asoma navy en los laterales por el inset de `surfaces()` (efecto previo, no es la bisagra). `next dev` con Turbopack falló una vez con 0xc0000142 (entorno Windows).

## Caras agrupadas + grafo 05 (2026-11-27, sin commit)
- Box: las secciones sin bisagra entre sí comparten cara: [Hero] [01+02] [03] [04+05+06] [CTA]. page.tsx agrupa (face > div > secciones); 01 y 02 giran en un mismo plano y siguen siendo secciones separadas (hairline intacto).
- Se descartó unir la ola 01→02 (no era el pedido); revertido.
- 05: `NetworkField` (Diagrams.tsx) a todo el ancho al pie de la sección, 1 hub principal. `networkPulse()` (animations.ts) dibuja y borra enlaces aleatorios entre nodos cercanos, en bucle; solo en vista; botón pausar/reanudar (WCAG 2.2.2, textos en content `relationships.motion`). Oculto <sm como los otros diagramas; sin bucle con reduced-motion.
- Evidencia (build previo a revertir la ola): typecheck, lint, 132 tests OK. Playwright: bucle activo (2-4 enlaces vivos), pausa congela, Enter/Espacio funcionan, foco visible, label es/en correcto, mobile y reduced-motion sin bucle ni botón, 0 overflow. Cara 01+02 con la misma rotación (bordes laterales alineados).
- Deuda: 404 de prefetch RSC `/start-a-conversation/?_rsc=` en desktop (ajeno a estos cambios, sin investigar).

## Onda de la navbar (TopRibbon) (2026-11-27, sin commit, sin verificar en navegador)
- TopRibbon.tsx ahora es cliente: oculto en "/" (es/en) vía usePathname de @/i18n/navigation; en el resto se dibuja y ondula en bucle (gsap.ticker reescribe los `d`, senos lentos de 8 s/5,3 s, borde superior fijo).
- La ondulación se pausa fuera de vista y con la pestaña oculta. Clic o toque alterna pausa/reanudar (WCAG 2.2.2, solo con puntero). Con reduced-motion queda estática. `data-m-pre` se libera en el `finally`.
- Se eliminó `ribbon()` de animations.ts y de PageMotion (el movimiento vive en el componente).
- Evidencia: typecheck, lint y 132 tests OK. Build bloqueado (abajo), Playwright pendiente.
- Fluidez (feedback del usuario: "no se ve fluida"). Antes: 7 puntos de control desplazados por separado (se quebraban las tangentes) y amplitud de ~2 px. Después: 49 muestras por curva con ola viajera (dos senos de 7 s y 4,6 s), reconstrucción Catmull-Rom a Bézier, amplitud 4,5→1,5 en la swoosh y 3,6→2 en la línea, sin tocar los clamps. Revisado solo con un script matemático, falta validarlo a ojo.
- Reemplazado a pedido del usuario: la forma ahora es fija y se animan los colores. El degradado (userSpaceOnUse, spreadMethod reflect) se desplaza con `gradientTransform` y da una vuelta completa cada 7 s (el usuario la pidió más rápida que los 14 s iniciales), con entrada suave. Se mantienen la pausa al pulsar, la pausa fuera de vista y el modo estático con reduced-motion. Typecheck, lint y tests OK; falta verlo en el navegador.

## Bloqueo activo: build Turbopack 0xc0000142
- Error literal: `TurbopackInternalError: [project]/src/app/globals.css [app-client] (css) … creating new process - node process exited before we could connect to it with exit code: 0xc0000142`.
- 2 fallos seguidos (`npm run build`), los anteriores pasaron. Hipótesis: Windows no puede crear el proceso worker de PostCSS (recursos del sistema / antivirus / heap del escritorio), no el código. Pendiente: reintentar tras cerrar terminales/reiniciar y repetir Playwright (pulse.mjs, group.mjs en %TEMP%\opencode).

## Red animada de fondo (2026-11-30)
- Home 05 (Relationships) y How We Work "A team that stays connected" usan src/components/visuals/NetworkStrip.tsx: canvas de fondo (absolute inset-0 -z-10), puntos que derivan y se enlazan por cercanía, sin texto ni botón de pausa (decisión del cliente; WCAG 2.2.2 queda mitigado solo con prefers-reduced-motion → frame estático).
- Salen: NetworkField (clústeres con etiquetas), networkPulse, content.relationships.clusters/motion.
- Densidad/legibilidad: DENSITY, LINK_ALPHA, NODE_ALPHA en NetworkStrip.
- Pendiente: NetworkDiagram en Diagrams.tsx quedó sin uso.

## SEO (2026-11-30)
- Metadatos ES/EN reescritos por intención con las 50 keywords del cliente; mapa completo en `docs/SEO.md` (incluye recomendaciones: hub de contenidos, GSC, autoridad, medición).
- JSON-LD en `src/lib/schema.ts` + `src/components/seo/JsonLd.tsx`: Organization + WebSite en layout; WebPage en las 4 páginas; BreadcrumbList en interiores; Service + OfferCatalog en Home; FAQPage en How We Work (10 preguntas). URLs desde `pageUrl()`, sin datos inventados.
- 3 FAQ nuevas por idioma: EE. UU.→México/LatAm, alcance de la validación y sectores.
- Evidencia: typecheck, lint y 136 tests OK; build OK (`SITE_INDEXABLE=true`). Playwright local 390 y 1440 en EN/ES: títulos, description, canonical, hreflang y JSON-LD válidos; 10 FAQ; 1 h1; sin overflow. Se mantiene el 404 de prefetch RSC de `/start-a-conversation/` (deuda previa).
- Pendiente: validar en Rich Results Test y GSC al abrir indexación; hub de contenidos en `/insights` requiere copy aprobado.

## Decisiones clave
- Contenido bilingüe en src/content/{es,en}.ts; mantener ambos sincronizados.
- Grafo de conocimiento en graphify-out/ (usar `graphify query` antes de grep amplio).

## Próximo paso
- Publicar según `docs/launch-checklist.md` (aviso de privacidad, correo real, `SITE_INDEXABLE=true` en Vercel) y entonces dar de alta GSC/Bing, enviar sitemap y arrancar el hub de contenidos de `docs/SEO.md`.

## Bloqueos
- Ninguno conocido. Docs del kit (PRD, ARCHITECTURE, etc.) no verificados.

## Checkpoint (2026-11-30)
- Plataforma real: Railway (no Vercel). Variables en Project → Service → Variables; **Redeploy** reconstruye, **Restart** no reinicia el build.
- Correo destino: alvaexpansion@gmail.com (entonces en `src/lib/site.ts`; hoy el footer lo lee de `team.json → contact`, ver checkpoint 2026-12-01). Remitente definitivo: `Alva <no-reply@alvaexpansion.com>`.
- Dominio `alvaexpansion.com` verificado en Resend (2026-11-30); remitente definitivo no-reply@alvaexpansion.com; pendiente Turnstile real y prueba de recepción.
- Resend: cuenta creada; `RESEND_API_KEY` aún no cargada. Turnstile real aún no configurado.
- Suite: `npm test` 10 archivos / 132 tests OK; lint y typecheck OK (verificado por el agente frontend).
- Rate limit: producción exige Turnstile real o `/api/contact` responde 503. Railway documenta `X-Real-IP`; el código prioriza `X-Forwarded-For` (posible evasión falsificando el header). Parche propuesto **pendiente de aprobación**, no aplicado.

## GA4 opt-in (2026-11-30, sin commit)
- Implementado GA4 con consentimiento opt-in. Gate: solo con `SITE_INDEXABLE=true` Y `NEXT_PUBLIC_GA_MEASUREMENT_ID` válido (`G-...`); sin ID no hay banner ni script. Staging no mide.
- Nuevos: `src/lib/analytics.ts` (validación ID, Consent Mode default denied → update granted, inyección idempotente de gtag.js, revocación y expiración de `_ga`/`_ga_*`), `src/lib/consent.ts` (clave `alva.analytics-consent.v1`, evento `alva:consent-open`, helpers puros), `src/components/consent/AnalyticsConsent.tsx`, `src/components/consent/ConsentSettingsButton.tsx`, `src/lib/__tests__/analytics.test.ts` (14 tests).
- Modificados: layout (provider con namespace `Consent`, montaje del banner), `SiteFooter` (botón de ajustes en Legal, oculto si GA está off), Cookie Policy real mínima EN/ES (sigue `noindex`, fuera del sitemap; botón de ajustes gateado a GA on), `messages/{en,es}.json`, `src/content/{types,en,es}.ts`, `src/global.d.ts`.
- SecDevOps: CSP Report-Only ampliada (`googletagmanager.com` en script/connect; `*.google-analytics.com` y `*.analytics.google.com` en connect; `*.google-analytics.com` en img), `.env.example` con `NEXT_PUBLIC_GA_MEASUREMENT_ID=`, `docs/launch-checklist.md` con cookies GA4 y pendientes.
- Decisiones: GA4 enhanced measurement cubre cambios de ruta del App Router (sin `page_view` manual); se guarda preferencia en localStorage (no cookie); al rechazar/revocar se expiran `_ga*`; el copy legal es mínimo y queda pendiente de aprobación legal; Privacy Notice sigue placeholder.
- Evidencia: `npm run lint` OK, `npm run typecheck` OK, `npm test` 11 archivos / 146 tests OK. Verificación final del build: `npm run build -- --webpack` compiló OK en 46 s, 18/18 páginas estáticas (+ `/_not-found`, API dinámica, robots y sitemap), sin warnings de tamaño. `--webpack` está soportado en Next.js 16.4.6.

## Bloqueo activo: build Turbopack 0xc0000142 (GA4)
- 2 intentos consecutivos de `npm run build` fallaron con el error literal:
  `Error [TurbopackInternalError]: [project]/src/app/globals.css [app-client] (css) ... creating new process ... node process exited before we could connect to it with exit code: 0xc0000142`
- Panic logs: `C:\Users\aryed\AppData\Local\Temp\next-panic-d5db785f10245e2f58c0f8d6205269eb.log` y `...-a470dd95e06efaf98a6c6df56284796a.log`.
- Hipótesis: mismo fallo ambiental previo de Windows (no puede crear el worker de PostCSS/Turbopack: recursos, antivirus o heap), no el código nuevo. No hubo tercer intento (regla de 2 fallos).
- Resuelto: el build funcionó usando el bundler webpack, lo que confirma que el fallo es ambiental de Windows, no del código. No fue necesario desplegar en Railway para verificar.
- `npm run build` sigue usando Turbopack por defecto y puede fallar en esta máquina; el build alternativo es `npm run build -- --webpack`.

## Pendientes GA4
- Cargar el ID real `G-...` en Railway → Variables y hacer Redeploy; sin ID la analítica queda apagada.
- QA manual con ID real: confirmar 0 peticiones a googletagmanager/google-analytics antes de aceptar; aceptar → page_view; rechazar/revocar → sin cookies `_ga*`.
- Aprobación legal de Cookie Policy (y Privacy Notice, aún placeholder).
- Verificación del build en Railway (Linux); el build local alternativo con `--webpack` ya pasó.

## GTM opt-in (2026-12-01)
- `NEXT_PUBLIC_GTM_ID` (formato `GTM-[A-Z0-9]+`, vacío = off) se valida en `src/lib/analytics.ts`; el banner aparece si hay GA4 o GTM y `SITE_INDEXABLE=true`. GTM solo se carga tras consentimiento (opt-in), nunca con `<noscript>`.
- Contenedor `GTM-5QZ6NBM8` inspeccionado: publicado pero VACÍO (0 tags/triggers). GA4 directo sigue siendo la única fuente de `page_view`; no se añade ningún tag GA4 desde el código.
- Bootstrap compartido: Consent Mode default denied → update granted una sola vez, `config` GA4 + `gtag.js` si hay ID, y `gtm.js` si hay contenedor; inyecciones idempotentes. Revocar actualiza consent a denied y expira `_ga*`.
- CSP Report-Only: `https://tagassistant.google.com` en `connect-src` y `frame-src` para Preview/Tag Assistant.
- Pendiente: si algún día se añade un tag GA4 dentro de GTM, configurarlo con `send_page_view: false` para no duplicar `page_view`.

## Selector de idioma (2026-11-30)
- Fix: en SSG de /es, `usePathname()` de next-intl devuelve "/cookie-policy/" (ruta interna con barra) y el switcher renderizaba "/es/cookie-policy/" (redirección). `toInternalPathname` (src/lib/locale.ts) normaliza a la clave de `routing.pathnames`; la opción actual va sin `locale` (sin /en/ forzado). El 307 de "/en/…" al cambiar ES→EN se mantiene: es lo que actualiza NEXT_LOCALE.
- En observación (no tocar sin aprobación): 404 RSC en enlaces legales. Con curl y navegación normal no da 404 (probable deploy o pestaña vieja). Sí se reproduce tras cambiar ES→EN con el switcher: prefetch `/how-we-work/`, `/cookie-policy/`, `/why-latin-america/?_rsc=5wVN6US65eJT-yJe` → 404 (también en prod con el código anterior).

## Equipo y contacto editables (2026-12-01)
- Equipo: `src/content/team.json` + `src/content/team.ts` (zod) sustituyen los arrays de `en.ts`/`es.ts`. Campos `id`, `name` ES/EN, `visible`, `photo`, `summary` ES/EN (Home) y `bio` ES/EN (About). Al 2026-12-01 había 3 visibles: `emilio` (ES «Emilio Rivas», EN «Emilio Garin»), `edgar` y `carlos-ramirez`, entonces el único con foto. El JSON-LD `employee` deriva de esos visibles. Se eliminó el override obsoleto `about.team.profiles.0.name` de `src/content/overrides.json`.
- `/admin` → pestaña Equipo: alta (id slug), edición de nombre/resumen/bio ES/EN, borrado, reordenado, ocultar/mostrar y subir/reemplazar/quitar foto JPG (≤4 MB). Guarda con `POST /api/admin/team` (auth, zod, body ≤4 MB) en `team.json`; la foto sube antes con `POST /api/admin/image` a `public/images/team/<id>.jpg` y el JSON se persiste al pulsar Guardar. En producción cada guardado es un commit a GitHub y requiere redeploy.
- Footer: email, teléfono y dirección salen de `team.json → contact`, editables desde Equipo. Email `mailto:`, teléfono `tel:`, dirección texto plano; vacíos no se renderizan. Hoy email alvaexpansion@gmail.com; teléfono y dirección pendientes de captura del cliente.
- Layout `TeamGrid`: 0 no renderiza; 1 tarjeta centrada; 2 grid; 3 o más anillo 3D (reemplazó al scroll-snap ≥4; ver checkpoint «Carrusel 3D circular del equipo»).
- Fotos opcionales en `ProfileCard` con `next/image`; puesto y contacto opcionales (ver checkpoint 2026-12-02), sin enlaces a perfiles personales.
- Contacto: `US` es la primera opción y queda preseleccionado (`DEFAULT_COUNTRY_CODE`); el país solo se envía cuando el tipo de consulta lo admite.
- Se retiraron `src/lib/flags.ts` y `NEXT_PUBLIC_SHOW_EDGAR_PROFILE`; la visibilidad ahora es el campo `visible` de `/admin`.

### Fix guardado local del panel
- Causa: `storageMode()` priorizaba `GITHUB_TOKEN` sobre el entorno, así que `next dev` guardaba en GitHub.
- Solución: `src/lib/admin/storage.ts` respeta `ADMIN_STORAGE` (`local`/`github`). Sin variable, development/test usa local aunque exista token; production usa GitHub con credenciales y, si faltan, `unavailable`. Producción rechaza `local` por disco efímero. `src/lib/admin/__tests__/storage.test.ts` cubre los casos.
- Estado: HEAD `3f5cf7b`, al día con origin/main; los commits remotos `Admin: actualiza equipo y contacto` (x2) y `Admin: reemplaza foto de equipo (carlos-ramirez.jpg)` están sincronizados. El guardado de Carlos en `team.json` quedó en el working tree sin commitear. El panel local muestra «Recarga el sitio» en vez de esperar redeploy.

### Archivos clave
- `src/content/team.json`, `src/content/team.ts`, `src/content/__tests__/team.test.ts`
- `src/components/admin/TeamEditor.tsx`, `src/app/admin/page.tsx`, `src/app/api/admin/team/route.ts`, `src/app/api/admin/image/route.ts`
- `src/components/ui/TeamGrid.tsx`, `src/components/ui/ProfileCard.tsx`, `src/components/layout/SiteFooter.tsx`
- `src/lib/countries.ts`, `src/lib/contact/form.ts`, `src/lib/schema.ts`, `src/content/overrides.json`
- `src/lib/admin/storage.ts`, `src/lib/admin/__tests__/storage.test.ts`, `public/images/team/carlos-ramirez.jpg`; `public/images/team/.gitkeep` mantiene el directorio.

### Verificación
- `npm run lint`: sin errores ni warnings. `npm run typecheck`: sin errores.
- `npm test`: 17 archivos / 203 tests, 0 fallos.
- `npm run build`: correcto, 23/23 páginas estáticas; rutas `/api/admin/team` y `/api/admin/image` presentes. Warnings preexistentes de Turbopack sobre acceso dinámico al filesystem en `src/lib/admin/storage.ts` (no rompen el build).

### Pendientes y riesgos
- El cliente debe capturar teléfono y dirección reales; faltan las fotos de Emilio y Edgar si se quieren.
- En producción, la vista previa de una foto nueva puede dar 404 hasta el redeploy.
- `/api/admin/image` bufferiza el multipart antes de validar el tamaño: riesgo residual solo para admin autenticado.
- No hubo prueba con navegador/Playwright.
- Quedan menciones históricas del flag en `instrucciones_para_agente_maestro_proyecto_alva.md` (documento histórico; no se reescribe).
- Nota de contenido: el nombre ES de Emilio es «Emilio Rivas» en Home y About (antes About lo sobrescribía a «Emilio Rivas» y Home ES mostraba «Emilio Rivas Garin»).

## Carrusel 3D circular del equipo (2026-12-01)
- Pedido y aprobado por el cliente: excepción explícita a «sin 3D», solo para este carrusel (detalle en `DECISIONS.md` › Diseño y marca y Movimiento).
- `TeamGrid`: 0 → nada; 1 → centrada; 2 → grid de 2; ≥3 → anillo 3D `TeamRing`. Se eliminó el carrusel scroll-snap.
- Ajuste tras revisión visual: sin relleno vacío en la tarjeta frontal; laterales con profundidad (escala, Z, `brightness`) en vez de lavado.
- Controles (flechas + dots) movidos encima del anillo, a 16 px de la pestaña de la frontal; tarjetas alineadas arriba (`self-start`).
- Gestos: arrastre con ratón y swipe táctil con seguimiento en vivo y asentamiento en la más cercana (40 px o 20 % del ancho); eje decidido en los primeros 8 px (vertical = scroll); wheel/trackpad horizontal no pasivo, solo previene si |deltaX| > |deltaY|, umbral 50 px, un paso por gesto con bloqueo de 150 ms; `select-none` y cursor grab solo durante el arrastre; un arrastre anula el clic posterior. Detalle en `DECISIONS.md` › Movimiento.
- Bug corregido (touch): el navegador captura implícitamente el puntero en el hijo tocado; al pedir `setPointerCapture` en el escenario, el hijo disparaba `lostpointercapture`, que burbujeaba y cancelaba el gesto. Fix: el escenario solo cancela si `event.target === event.currentTarget`.
- Archivos: `src/components/ui/TeamGrid.tsx`, `messages/es.json`, `messages/en.json` (`Ui.teamSlide`, `Ui.teamGoTo`).
- Verificación: lint y typecheck OK; `npm test` 203/203. Playwright (playwright-core temporal fuera del repo, Chromium 1255) en `/es/` y `/es/nosotros/` a 1440 y 390: anillo con 3 tarjetas, flecha siguiente → «Edgar Hintze. 2 de 3», 0 px de overflow horizontal, 0 errores de consola. `next build` no se repitió; el último completo (antes del anillo) pasó 23/23.
- Lección: ejecutar `next build` con `next dev` corriendo en el mismo directorio tumba el dev server (sobrescribe `.next`).
- Verificación de gestos (Playwright, script temporal fuera del repo): drag con ratón 1→2; swipe táctil izquierda 1→2 y derecha 2→1; swipe vertical hace scroll sin cambiar de tarjeta; wheel horizontal 2→3; wheel vertical hace scroll. Lint, typecheck y 203/203 tests OK. Build no repetido (dev server activo).
- Pendientes: probar en Safari (primer uso de `preserve-3d` y `overflow-x: clip`); correr `next build` con el dev server detenido antes de commitear; en dev, el loader de primera visita (`RouteLoader`, estado `initial`, `pointer-events: auto`) bloquea toques/clics 1–3 s: comprobar su duración en producción.

## Detalles de las tarjetas del equipo (2026-12-02)
- Carlos Ramírez se borró desde el panel; después se añadió `eduardo-gonzalez` (Eduardo Gonzalez), visible. Hoy hay 3 visibles: Emilio, Edgar y Eduardo. `public/images/team/carlos-ramirez.jpg` sigue en el repo, huérfana.
- Nuevos campos por integrante en `team.json`/`team.ts` (zod): `role` ES/EN (≤120), `location` ES/EN (≤200), `email` (vacío o válido ≤254) y `phone` (vacío o patrón `^[+0-9()\-.\s]{3,40}$`). Emilio y Edgar tienen `location` «Ciudad de México, MX» / «Mexico City, MX»; `role`, `email` y `phone` ya tienen valores en el JSON (no se tocaron en el rediseño).
- `/admin` → Equipo: inputs de puesto ES/EN, ubicación ES/EN, correo y teléfono; validación cliente y payload actualizados.
- `ProfileCard` (`default`, grid de 1–2): foto 4:3 → fila nombre+puesto (puesto inline a la derecha) → hairline → contacto (ubicación → correo → teléfono) → bio. Puesto y bloque de contacto solo si hay datos; los vacíos no dejan hueco. Contacto con pin/sobre/teléfono, `mailto:`/`tel:`, iconos SVG de 16 px y etiquetas sr-only. Relaja «solo nombre y bio»; sigue prohibido enlazar perfiles personales o sociales. JSON-LD no añade estos datos. Claves `Ui`: `teamContact`, `teamLocation`, `teamEmail`, `teamPhone`.
- Archivos: `src/content/team.{json,ts}`, `src/components/ui/ProfileCard.tsx`, `src/components/admin/TeamEditor.tsx`, `messages/{es,en}.json`.
- Verificación: lint y typecheck OK; `npm test` 17 archivos / 208 tests; `npm run build` OK con el dev server detenido y devuelto a :3000. Playwright 1440/390 en `/es/`, `/` y `/es/nosotros/`: 2 tarjetas en la verificación de ese momento, ubicación visible en ambas, 0 overflow horizontal, 0 errores de consola. Con 2 integrantes se usa la grid; el anillo 3D sigue desde 3.
- Pendientes: probar un email largo real; decidir si se borra la foto huérfana de Carlos.

## Rediseño ancho del carrusel (2026-12-02)
- El ancho afecta solo al anillo 3D (3+); el puesto inline a la derecha del nombre aplica a ambas variantes. La grid de 1–2 y la tarjeta única conservan su layout.
- Ancho: 88vw en móvil y 65vw desde `md`, sin tope. En ≥1024 px, tarjeta en dos columnas: izquierda ~36 % con foto arriba (`clamp(17rem,30vw,26rem)`, `object-cover`) y debajo solo contacto (correo → teléfono → ubicación); derecha con fila nombre+puesto, hairline y bio completa. Por debajo de 1024 px se apila: foto 3:2 → fila nombre+puesto → hairline → contacto (correo → teléfono → ubicación) → bio. Sin foto, la izquierda solo muestra contacto y no deja huecos; el DOM pone el nombre primero y CSS grid/order sube la foto en móvil. El puesto va inline a la derecha del nombre (`flex-wrap`, `items-baseline`, gap 16 px); vacío no deja hueco y si no cabe baja de línea sin desbordar.
- Geometría: inclinación 26°; perspectiva 1400 px móvil / 2200 px desde `md`; radio 1.8 × ancho con 3 y 1.05 con 4+; compresión horizontal solo con 3 (`--ring-squeeze` 0.5, 0.35 desde `xl`); elipse decorativa a 1.45 × ancho. La compresión recupera laterales visibles sin tapar el texto frontal; bajar el radio no aumentaba el peek por la perspectiva.
- Medidas: peek por lado 197 px a 1440, 179 a 1024, 134 a 768 y 23 a 390; default con 2 integrantes 632×874 a 1440 y 350×772 a 390 (con fotos y bio larga); anillo 936×595 a 1440, 666×465 a 1024 y apilado correcto a 390. Nombre y puesto en la misma línea (gap 16 px); puesto vacío sin hueco; 0 overflow horizontal y 0 errores de consola.
- Flechas, dots, wheel, drag de ratón y swipe táctil verificados con el ancho nuevo. Lint y typecheck OK; `npm test` 208/208; `npm run build` exit 0 (23/23).
- Estado: 3 integrantes visibles (`emilio`, `edgar`, `eduardo-gonzalez`) y el anillo ya se ve en el sitio. Emilio y Edgar tienen fotos, rol Fundador/Founder, correo y teléfono; Eduardo tiene foto, rol «Desarrollador»/«Developer», correo y teléfono.
- Git: los 6 commits remotos del panel se integraron por fast-forward en `77edb59`; la versión local con el typo se descartó y se conservó la remota.
- Pendientes: subir fotos reales (las actuales de Emilio, Edgar y Eduardo son placeholders idénticos, hash `c0b4a6d…`); Safari sin probar (`preserve-3d` + `display: contents`); a 1024/768 las laterales se recortan en el borde del viewport por diseño; decidir si se borra la foto huérfana `carlos-ramirez.jpg`.

## Home › equipo como archivo (2026-12-02, sin commit)
- Antes: la home usaba el anillo 3D compartido con About. Después: la home usa `src/components/home/TeamArchive.tsx` (índice tipo archivo) y About conserva `TeamGrid`/anillo sin cambios.
- Archivo: cabecera DM Mono (Nº · Nombre · Puesto · Ubicación, solo md+) y filas `h3 > button[aria-expanded]` con nº, nombre serif (`text-title`, `display-2` desde xl), puesto y ubicación. La fila activa pasa a verde e itálica y una hairline `bg-brand-gradient-x` se dibuja bajo ella.
- Tarjeta: folder azul con pestaña (foto 3:2, nombre, puesto, ubicación solo lg y resumen). En lg+ va en una columna derecha fija que sigue a la fila activa (translateY con clamp para no pasar del final de la lista). Por debajo de lg es un acordeón inline (`grid-rows 0fr→1fr`; desde md alineado a la columna del nombre, `max-w-md`). Se renderiza dos veces (`lg:hidden` / `hidden lg:block`): `display:none` deja una sola copia en el árbol de accesibilidad. `aria-controls` apunta a ambas.
- Interacción: hover de ratón o foco de teclado (`:focus-visible`) activa; la tarjeta persiste al salir (WCAG 1.4.13); Esc cierra. Clic con ratón mantiene abierta; táctil, Enter y Espacio alternan. Por defecto, la 1.ª abierta. `motion-reduce` = instantáneo.
- i18n: `Ui.teamArchiveIndex|Name|Role|Location` en `messages/{es,en}.json`.
- Evidencia: lint y typecheck OK; `npm test` 208/208. Playwright (script temporal `%TEMP%/opencode/archive*.mjs`) en `/` y `/es/` a 1440, 1024, 768 y 390: 0 overflow, 0 errores de consola, 0 respuestas ≥400; hover, persistencia, Tab, Esc, Enter y tap abrir/cerrar OK; outline de foco visible; filas ≥72 px de alto; About sigue con 1 carrusel y 0 filas de archivo.
- Aviso: durante la sesión se añadieron desde el panel 6 integrantes (ana, jorge, diego, xavier, edzon, oziel; `team.json` + `public/images/team/oziel.jpg`), sin foto ni resumen en varios casos; Eduardo tiene resumen lorem ipsum. No los toqué.
- Deuda: `next build` no ejecutado (dev server activo); Safari sin probar; con 9 integrantes la lista mide ~1300 px en desktop: valorar un tope (p. ej. 6 + «Ver todo el equipo») si el equipo crece; `scrollIntoView` en Playwright no dispara el reveal (Lenis), hay que usar wheel.

## Home › equipo como archivero (2026-12-02, sin commit) — sustituye al «archivo» anterior
- Pedido del cliente: carpetas apiladas con nombre y puesto en la pestaña; clic despliega el resumen. `TeamArchive.tsx` y las claves `Ui.teamArchive*` se borraron; la home usa `src/components/home/TeamCabinet.tsx`. About sin cambios (anillo).
- Diseño: una carpeta por integrante. Pestaña = `h3 > button[aria-expanded]` (nombre serif `text-card-title`, puesto DM Mono, + que rota a ×), escalonada izq/centro/der (md+: `justify-*`, ancho `min(26rem,42%)`; móvil: sangría 0/1.5/3 rem, ancho `100%-3rem`). Debajo, una franja de 20 px del cuerpo; la esquina bajo la pestaña al ras queda recta. Colores en ciclo `alva-blue → g1 → teal → g3 → green` (papel ≥6.12:1). Hairline `border-alva-paper/25` arriba de la pestaña para separar colores parecidos.
- Abierta: región `role=region` con `aria-labelledby`, acordeón `grid-rows 0fr→1fr`; foto 4:5 (md+, 14rem) o 4:3 (móvil), ubicación, hairline y resumen (`max-w-62ch`). Sin enlaces. Todas cerradas al cargar; solo una abierta. Hover/foco: la carpeta sube 4 px (`has-[button:hover|focus-visible]`). Teclado: Enter/Espacio alternan, ↑/↓/Inicio/Fin mueven el foco. Anillo de foco papel con offset −6 px (dentro de la pestaña, visible en cualquier color).
- Evidencia: lint y typecheck OK; `npm test` 208/208. Playwright (`%TEMP%/opencode/cabinet.mjs`) en `/` y `/es/` a 1440/1024/768/390: 9 carpetas cerradas al inicio, abrir 2 → solo 2, abrir 3 → solo 3, tap cierra, ↓/Fin/Enter/Espacio OK, pestañas ≥56 px de alto, 0 texto desbordado, 0 overflow, 0 errores de consola, 0 respuestas ≥400; About sigue con 1 carrusel.
- Deuda: `next build` sin correr (dev server activo); Safari sin probar; con 9 integrantes la pila mide ~760 px en desktop (aceptable); los nuevos integrantes siguen sin foto/resumen y Eduardo con lorem ipsum.

## Home › archivero pulido (2026-12-02, sin commit)
- Antes: ciclo de 5 colores (blue/g1/teal/g3/green, vecinos casi iguales); pestañas sin puesto más bajas; hairline papel arriba de cada pestaña; ubicación en sans + hairline suelta; foto móvil 4:3 a todo el ancho.
- Después (`TeamCabinet.tsx`): 3 tonos alternos `alva-blue → alva-teal → alva-green`; etiqueta DM Mono `01 · PUESTO` sobre el nombre (nº `aria-hidden`, `flex-col-reverse` para que el lector diga el nombre primero; `\u00a0·` evita el punto suelto); alto mínimo uniforme `min-h-18`/`md:min-h-20`; sombra superior con `--color-alva-navy` en vez del hairline; ubicación como eyebrow DM Mono sin hairline; foto móvil cuadrada de 7 rem (md+: 4:5, 14 rem).
- Evidencia: lint, typecheck OK; `npm test` 208/208; `npm run build` OK. Playwright (`cabinet.mjs` + `cabquick.mjs`) en `/` y `/es/` a 1440/1024/768/390: 9 carpetas, todas cerradas al inicio, acordeón de una en una, ↓/Fin/Enter/Espacio OK, foco papel −6 px, pestañas ≥72 px (móvil) / 80 px, 0 overflow, 0 respuestas ≥400, 0 errores de consola (verificado en 390 es y 1440 en), About con 1 carrusel.
- Deuda: Safari sin probar; en 390 px «03 · DESARROLLADOR» pasa a dos líneas (pestaña más alta); faltan fotos/resúmenes de los integrantes nuevos.

## Idioma inicial siempre inglés (2026-12-02, sin commit)
- Antes: en "/" next-intl elegía idioma por cookie NEXT_LOCALE y luego Accept-Language. Después: `localeDetection: false` en `src/i18n/routing.ts`; "/" y rutas sin prefijo siempre en inglés; español solo con el selector o "/es".
- Evidencia: lint, typecheck, 208/208. Playwright (`%TEMP%/opencode/locale.mjs`): navegador es-MX → "/" lang=en; cookie NEXT_LOCALE=es → "/" lang=en; "/es" lang=es; "/about" con navegador es → en; 0 errores, 0 respuestas ≥400.
- Deuda: la cookie NEXT_LOCALE se sigue escribiendo pero ya no decide el idioma; la Política de Cookies (en.ts/es.ts) aún dice que «recuerda el idioma». Pendiente decidir si se elimina la cookie (`localeCookie: false`) y se ajusta ese texto.
- Resuelto (mismo día): `localeCookie: false` en `routing.ts`; ya no se escribe NEXT_LOCALE. Quitada la fila NEXT_LOCALE y las menciones al idioma en la Política de Cookies (`src/content/en.ts`, `es.ts`) y en el aviso de cookies (`messages/{en,es}.json` › description). DECISIONS.md actualizado. Evidencia: lint, typecheck, 208/208; Playwright (`locale2.mjs`): navegador es → en; selector ES → `/es/como-trabajamos/` lang=es; volver a "/" → en; 0 cookies tras navegar; tablas solo `_ga` y `_ga_<container-id>`; 0 errores, 0 respuestas ≥400.

## Home › archivero responsivo y contacto (2026-12-03, sin commit)
- Antes: el escritorio había quedado con pestañas a todo el ancho y el nombre escalonado por `text-align`; se perdió la forma de pestaña. Después (`TeamCabinet.tsx`): en móvil las pestañas siguen a todo el ancho; desde md vuelven a `min(26rem,42%)` escalonadas izquierda/centro/derecha con `justify-*` y las esquinas del cuerpo bajo la pestaña al ras. El relleno de esquinas pasó de dos spans de 12 px a pintar la fila entera (`h3`) con el color de la carpeta anterior: las carpetas quedan unidas sin huecos de papel y la pestaña conserva su silueta. Contacto dentro de la carpeta abierta: correo y teléfono como `mailto:`/`tel:`, con etiqueta sr-only (`Ui.teamEmail`/`teamPhone`), subrayado y foco papel; los vacíos no se renderizan. En móvil la foto (7 rem) queda a la izquierda con la ubicación al lado y el resumen/contacto a todo el ancho; desde md los detalles van en una sola columna junto a la foto (11 rem; 14 rem en xl) sin el hueco que dejaba la foto a dos filas.
- Evidencia: lint, typecheck y 208/208 tests. Playwright (`finalteam.mjs`, `finalteam2.mjs`, `seams2.mjs`, `seamzoom.mjs`) en `/` y `/es/` a 320/390/768/1024/1440/1920: pestañas 350 px a todo el ancho en 390 y 416 px escalonadas en x 72/512/952 en 1440; 6 iniciales, «Ver todo» → 9 con foco en la 07 y esquina inferior de 12 px; una sola abierta; ↑/↓/Inicio/Fin/Enter/Tab OK; enlace de contacto con anillo papel; 0 overflow, 0 errores de consola, 0 respuestas ≥400.
- Decisión: se descartó el autoscroll al abrir. Peleaba con Lenis y dejaba la pestaña bajo el header; ahora la página no se mueve al abrir (el usuario ya ve la pestaña que pulsa).
- Deuda: Safari sin probar; el botón «Ver todo» usa el anillo azul global (superficie clara), no el papel de las pestañas; el alto de pestaña en móvil es 70.7 px por el contenido (no 64); faltan fotos/resúmenes de Ana, Jorge, Diego, Xavier y Edzon; Oziel no tiene resumen.

## Home › archivero: unión y área de clic (2026-12-03, sin commit)
- Antes: al pasar el ratón o enfocar, la carpeta subía 4 px y abría un hueco de papel; la pestaña llevaba sombra oscura; la franja cerrada medía 20 px (escritorio) / 12 px (móvil) y solo la pestaña abría.
- Después (`TeamCabinet.tsx`): fuera el `-translate-y-1` y su transición; fuera la sombra de la pestaña; franja cerrada `h-6 md:h-10` (24/40 px) para que pestaña y cuerpo lean como una carpeta. Toda la franja cerrada abre (`onClick` en el cuerpo solo si está cerrada, `cursor-pointer`); la pestaña sigue siendo el control accesible (`aria-expanded`/`aria-controls`) y el foco de teclado. Sin cambios de color, tipografía, escalonado, contactos ni «Ver todo».
- Evidencia: lint, typecheck y 208/208. Playwright (`reviewteam.mjs`, `final3.mjs`) en 320/390/768/1024/1440/1920: `transform:none` en hover y foco (sin huecos), clic en el extremo de la franja abre, clic en el panel abierto no cierra, Enter/Espacio/↑/↓/Inicio/Fin OK, foco papel, «Ver todo» 6→9 con foco en 07, contactos `mailto:`/`tel:`, 0 overflow, 0 errores de consola, 0 respuestas ≥400.
- Deuda: el clic en la franja no mueve el foco a la pestaña (atajo de ratón; el control de teclado es la pestaña); Safari sin probar; Ana, Jorge, Diego, Xavier y Edzon siguen sin foto/resumen ni contacto; Oziel sin resumen.

## Home › archivero: separador y compactado (2026-12-03, sin commit)
- Antes: carpetas cerradas unidas por color, sin línea; pestaña 80 px (escritorio) / 71 px (móvil) y franja 40/24 px; altura cerrada 120/95 px.
- Después (`TeamCabinet.tsx`): borde superior de 2 px en `alva-navy` (la tinta de la marca) en cada carpeta menos la primera; pestaña compactada a 68/61 px (`py-2`, sin gap, `min-h-14 md:min-h-16`); franja cerrada 32/24 px. Altura cerrada 100/85 px (17%/10% menos). Sin tocar colores, tipografía, escalonado, contactos ni «Ver todo».
- Evidencia: lint, typecheck y 208/208. Playwright (`reviewteam.mjs`) en 1440/1024/768/390: pestañas 68/64/64/61 px, franjas 32/32/32/24 px, h3 70/66/66/63 px con borde 2 px `rgb(6,26,51)`; clic en la franja abre; hover/foco sin transform; 0 overflow, 0 errores de consola, 0 respuestas ≥400. Inspección 3x (`seamzoom.mjs`) confirma la línea en el borde superior de cada carpeta.
- Deuda: el separador es sutil sobre azul/teal (tinta sobre fondos oscuros); Safari sin probar; el clic en la franja no mueve el foco; faltan fotos/resúmenes/contacto de varios integrantes.
- Actualización: el borde superior de 2 px se retiró; ver «contorno y esquinas».

## Home › archivero: contorno y esquinas (2026-12-03, sin commit)
- Antes: un borde de 2 px cruzaba la fila completa de cada carpeta; las esquinas superiores redondeadas del cuerpo dejaban huecos de papel en los laterales.
- Después (`TeamCabinet.tsx`): fuera la línea del `h3`. Contorno de 1 px en `alva-navy` en la pestaña (arriba y lados, sin borde inferior) y en el cuerpo solo en los lados; los bordes superior e inferior del cuerpo se omiten para no cruzar la carpeta (el superior coincidía con la pestaña y el inferior con la fila de la carpeta siguiente). La pestaña se superpone 1 px al cuerpo (`-mb-px`, `z-10`). Detrás de las esquinas superiores del cuerpo, dos rellenos de 12 px con el color de la carpeta anterior (excepto la primera) eliminan los huecos laterales de papel. Compactado final: pestaña ≈62 px en móvil y ≈69 px en escritorio; franja 12 px en móvil y 20 px en escritorio; altura cerrada ≈74/89 px. En móvil la pestaña va a todo el ancho, el cuerpo mantiene las esquinas superiores rectas y el contorno lateral rodea el bloque.
- Evidencia: lint, typecheck y 208/208. Playwright (`reviewteam.mjs`) en 1440/1024/768/390 y comprobación en 320/1920: contorno lateral de 1 px, franjas 20/12 px, foco papel con offset -6 px, sin transform en hover/foco, clic en la franja abre, «Ver todo» 6→9, 0 overflow, 0 errores de consola, 0 respuestas ≥400. Inspección a 3x (`folder2-zoom2.png`) confirma que no queda ninguna línea horizontal dentro de la carpeta.
- Deuda: el contorno de 1 px se nota poco sobre los tonos oscuros; la primera carpeta conserva las esquinas de papel (no hay carpeta arriba); Safari sin probar; faltan fotos/resúmenes/contacto de varios integrantes.

## Home › archivero: hover y 3D (2026-12-03, sin commit)
- Solo en carpetas cerradas. Al pasar el ratón, la pestaña se inclina hacia el cursor (±3°) y se acerca 32 px en Z (perspectiva 800) con una sombra; el cuerpo no se mueve y solo suma una sombra suave. El foco de teclado eleva la pestaña sin inclinarla y mantiene el anillo papel. El puntero escribe `--folder-rx`/`--folder-ry` en el `li`; touch no inclina y reduced motion deja `transform: none` sin transición.
- De paso se corrigió el token de la franja, que había quedado como `"h-3 m d:h-5"`: ahora es `h-3 md:h-5` (12 px móvil / 20 px escritorio).
- Evidencia: lint, typecheck y 208/208. Playwright (`hover3d.mjs` + comprobación final): hover con matrix3d, z-index 20 y sombras en pestaña/cuerpo; foco papel con elevación; reduced motion `transform: none`; 0 overflow, 0 errores de consola, 0 respuestas ≥400. Capturas `team-hover-correct-1440.png`, `team-focus-1440.png`.
- Deuda: Safari sin probar; en táctil no hay hover (se abre al tocar); el efecto es sutil a simple vista y más claro con el movimiento del cursor.

## Home › archivero: corrección UX/UI (2026-12-03, sin commit)
- Carpetas superpuestas reales: cada carpeta (menos la última) tiene una cola `--folder-tail` (4.5rem móvil / 5.5rem md) que corre bajo la siguiente (`-mt-(--folder-tail)`); se eliminaron el relleno del `h3` y los spans de esquina. La última tiene `min-h` ≥ cola para que nada asome. Sin bordes navy; separación con `drop-shadow` hacia arriba en `.team-folder` (`globals.css`).
- Hover/foco: se eleva la carpeta entera (`translateY(-0.5rem)` + inclinación ±1.5°) solo si `data-lift` (cerrada y con datos); no sube de z-index. Reduced motion sin transform.
- Salto al abrir: si la abierta está arriba, se cierra sin transición y `useLayoutEffect` compensa el scroll; `overflow-anchor: none` en `<html>` durante 700 ms (el anchoring nativo elegía la ola de la sección). Medido: 331 px → 0 px (1440/390).
- Integrantes sin foto/resumen/ubicación/contacto: pestaña estática (sin botón ni panel vacío); ↑/↓/Inicio/Fin los saltan.
- Panel abierto: foto | resumen | meta (`dl`, ubicación/correo/teléfono) en 3 columnas desde lg; sin resumen, la meta ocupa su lugar. `h3 > div` → `span` (HTML válido).
- Pie: «Show {count} more»/«Ver {count} más» con chevron a la izquierda; a la derecha avatares (4 + «+N»), «9 PEOPLE» y `ButtonLink` large «Meet the team». `Team.tsx` pasa `link`; si no hay integrantes solo muestra el botón. i18n `Ui.teamShowAll|teamShowLess|teamPeople`.
- Evidencia: lint, typecheck, 208/208. Playwright (`%TEMP%/opencode/audit-team.mjs`, `jump.mjs`) en 320/390/768/1024/1440/1920: 0 overflow, 0 errores de consola, 0 respuestas ≥400, ↓/Fin/Enter OK, «Show 3 more» → 9 con foco en el primer botón nuevo.
- Deuda: Safari sin probar; con Lenis en plena inercia puede quedar un desfase mínimo; muchos integrantes siguen sin datos.

## About › carrusel del equipo: coverflow y fotos redondas (2026-12-03, sin commit)
- `TeamGrid.tsx`: el anillo 3D pasa a coverflow (`coverPose`): activa plana, anterior/siguiente a los lados (`SIDE_SHIFT` 0.8 W, `SIDE_YAW` −28°, borde interior hacia atrás, escala 0.84, brillo 0.7); el resto oculto a ±1.5 (opacity 0, sin puntero). Nada al fondo; se quitó la elipse decorativa. Ancho `--card-w`: 88vw / md `min(65vw,52rem)`. Máscara horizontal md+ para que las laterales se desvanezcan en el borde.
- Altura: el escenario toma la altura de la activa (ResizeObserver, transición 700 ms); las laterales se recortan a esa altura con fundido inferior. Perfiles sin bio = tarjeta compacta.
- Hit-testing: el escenario lleva `pointer-events-none` (su plano z=0 tapaba las laterales) y las slides `pointer-events-auto`; clic en lateral la trae al frente; arrastre/teclado/trackpad igual.
- Controles: puntos desde md; en móvil contador «01 / 09» (`aria-hidden`; el live region ya anuncia).
- `ProfileCard.tsx`: un solo layout (se quitaron `layout` y `sizes`): cabecera con avatar redondo (5/7/9 rem, anillo salvia, iniciales si no hay foto, `alt=""`), nombre+puesto, hairline y contacto en fila (md+); en móvil contacto debajo; bio a todo el ancho `max-w-70ch`.
- Home: foto de la carpeta abierta redonda (5/8/9/10 rem) con anillo papel y offset del color de la carpeta (`RING_OFFSETS`).
- `src/lib/scroll-anchor.ts` (`holdScrollAnchor`): desactiva `overflow-anchor` en `<html>` durante la transición; lo usan TeamCabinet y TeamGrid (sin él el carrusel saltaba hasta 135 px al cambiar de altura).
- Evidencia: lint, typecheck, 208/208. Playwright (`about-full.mjs`, `about-jump.mjs`, `side-click.mjs`, `audit-team.mjs`) en 320/390/768/1024/1440/1920: teclado →, clic lateral (md+), arrastre, altura escenario = tarjeta activa (140–244 px en perfiles vacíos), scrollY estable, 0 overflow, 0 errores de consola, 0 respuestas ≥400.
- Deuda: la lateral izquierda muestra su mitad derecha (contacto/bio), no el nombre; en móvil las laterales solo asoman ~20 px (se navega con flechas/swipe); Safari sin probar.

## Home › equipo vuelve al carrusel (2026-12-03, sin commit)
- `src/components/home/Team.tsx` usa `TeamGrid` (`variant="summary"`, mismo coverflow que About) + `ButtonLink` large centrado «Meet the team» (ancho completo en móvil). `TeamCabinet.tsx` se conserva sin uso (decisión del cliente); sus claves `Ui.teamShowAll|teamShowLess|teamPeople` siguen en messages.
- Evidencia: lint, typecheck, 208/208. Playwright (`home-car.mjs`) en `/es/` 320–1920: teclado, clic lateral (md+), arrastre, altura = tarjeta activa, 0 overflow, 0 errores, 0 ≥400.

## Legal › aviso de privacidad provisional (2026-12-03, sin commit)
- Antes: `/privacy-notice` y `/es/aviso-de-privacidad` eran `PlaceholderPage` (nombre + aviso neutro), `noindex` y fuera del sitemap.
- Ahora: página real en `src/app/[locale]/privacy-notice/page.tsx` con hero, banner `role=note` «Borrador provisional / Provisional draft», fecha, 9 secciones y bloque de contacto. Sustituye al placeholder; sigue `noindex` y fuera del sitemap hasta revisión legal.
- Contenido: `SiteContent.privacyNotice` (`PrivacyNoticeContent` en `types.ts`) en `en.ts`/`es.ts`: meta, hero, draft, updated, sections[] (responsable, datos, finalidades, base legal, conservación, encargados, derechos ARCO, cookies, cambios), contact y links.cookieLabel. Redactado con IA; el banner lo declara y avisa que no es asesoría jurídica. Domicilio CDMX marcado como pendiente; derecho a acudir al INAI.
- Contacto: correo leído de `team.json` con `getTeamContact(locale)` (`mailto:`), así coincide con el footer; si está vacío no se renderiza. Enlace a Política de Cookies.
- Panel: sin API nueva. Al vivir en `SiteContent`, `listEditableFields` lo incluye y `AdminEditor` ya tenía la etiqueta «Aviso de privacidad»; todos los encabezados y párrafos son editables por overrides (requiere redeploy en producción, como el resto de textos).
- Comentario del sitemap actualizado: ambas páginas legales siguen `noindex` pendientes de revisión.
- Evidencia: lint, typecheck, `npm run build` (23/23, rutas `/en/privacy-notice` y `/es/privacy-notice`), 210/210 tests (nuevo `src/content/__tests__/privacy.test.ts`: contenido en ambos idiomas y paths editables). Playwright (`privacy-check.mjs`, `privacy-shots.mjs`) en `/privacy-notice` 1440 y `/es/aviso-de-privacidad` 390/1440: h1 correcto, banner, fecha, 11 h2, `mailto:` al correo del footer, `noindex, follow`, canonical, 0 overflow, 0 errores de consola, 0 respuestas ≥400.
- Nota de entorno: el dev server en 3000 tenía cacheado el módulo de contenido; hubo que reiniciarlo para ver la página. `next dev` no admite una segunda instancia en el mismo directorio.
- Deuda: texto pendiente de revisión legal; domicilio completo sin confirmar; datos de encargados descritos por categoría (hosting, correo, Google Analytics) sin listar proveedores; borrar `PlaceholderPage` cuando no queden rutas que lo usen.

## Home › video resumen en el hero (2026-12-03, sin commit)
- Video analizado: `public/video/alva_explainer_16x9_v3.mp4`, 58 s, 1920×1080, H.264 + AAC, 18.25 MB, narración y subtítulos en inglés incrustados. Su orden repite la home (hero → región → Validate/Build/Scale → You bring/Alva brings → CTA), así que va como resumen general, no dentro de una sección.
- Ubicación: acción terciaria en el hero bajo los dos botones, «Watch the overview · 58 sec» / «Ver el resumen · 58 s» + badge EN en español. Abre un modal nativo `<dialog>`; sin autoplay.
- `src/components/home/OverviewVideo.tsx` (cliente): diálogo con `<video controls playsInline preload="none" poster>`, el `<video>` solo se monta al abrir; al cerrar pausa y vuelve a 0; foco vuelve al botón; Esc, clic en backdrop y botón cierran; `alva:dialog` pausa Lenis; `data-dialog-open` bloquea el scroll. Estilos `.overview-dialog` + backdrop compartido con `.conv-dialog` en `globals.css`; animación desactivada con reduced motion.
- Contenido editable: `home.hero.video` (`label`, `duration`, `title`, `description`, `languageNote`, `close`) en `en.ts`/`es.ts` y `types.ts`; aparece en el panel dentro de Home. El `src` y el póster viven en el componente.
- Assets: original respaldado en `%TEMP%/opencode/alva_explainer_16x9_v3.original.mp4`. Recomprimido a `public/video/alva-explainer-1080p.mp4` (H.264 CRF 27, AAC 96k mono, faststart, 5.6 MB, −69%) y póster `public/video/alva-explainer-poster.webp` (fotograma 16 s del mapa, 1600 px, 65 KB). ffmpeg 9.1 essentials descargado en `%TEMP%/opencode/ffmpeg` (no es dependencia del proyecto).
- Evidencia: lint, typecheck, 210/210 tests, build 23/23. Playwright (`video-modal.mjs`, `video-play.mjs`, `hero-video-check.mjs`, `video-mobile-es.mjs`) en 320/390/768/1024/1440/1920: sin peticiones de video/póster antes de abrir; al abrir solo póster; al reproducir MP4 206 y `currentTime` avanza; Esc/backdrop cierran y el foco vuelve; badge EN; 0 overflow, 0 errores de consola, 0 respuestas ≥400.
- **Actualización 2026-12-04 (sin commit):** se quitó el modal. `OverviewVideo` (server component) muestra el video inline bajo los CTAs (`max-w-2xl rounded-2xl`, `preload="none"`, sin autoplay) con `figcaption` duración · languageNote. Se borraron `.overview-dialog` del CSS y `label`/`close` del contenido; `description` no se muestra. WhyPartner pasa `rounded` a `ExpandingCards` (`rounded-lg` en cada `<li>`); MarketMeaning sin cambios.
- Deuda: video solo en inglés (en ES se avisa); 1080p único (no hay variante 720p para móvil); subtítulos incrustados, sin pista WebVTT; cambiar el video desde el panel requeriría endpoint de subida.

## Contenido › documento ALVA v1.2 (2026-12-03, sin commit)
- Aplicadas las fichas pendientes desde FAQ: C-03 (12 preguntas y nuevo orden), L-01, N-01 (`about.partnership` ahora `paragraphs[]`), M-01 a M-10 (metas y JSON-LD) y verificación de I-01 a I-05.
- Corregidos dos puntos ya aplicados: C-01 había reemplazado el segundo párrafo de Local Build en vez de añadir la frase (EN/ES), y faltaba I-04.4 ES en `overrides.json`.
- FAQPage toma las 12 preguntas del contenido; `Faq.tsx` separa respuestas con línea en blanco en párrafos. `AREA_SERVED` quedó como `[{Place, Latin America}]`; test de schema y de teléfono de equipo actualizados a los datos vigentes.
- Evidencia: lint, typecheck, 210/210 tests.

## Equipo › biografías justificadas (2026-12-03, sin commit)
- `ProfileCard` aplica `text-justify` a los párrafos de biografía (Home resumen y About completo). Sin cambios de copy ni de tarjeta.
- Evidencia: lint, typecheck, 210/210 tests. Playwright About y Home ES, 1440 y 390: `text-align: justify`, 0 overflow, 0 errores de consola, 0 respuestas ≥400. Capturas: `bio-justify-*.png` en `%TEMP%/opencode`.
- Deuda: en medidas cortas la justificación abre espacios; sin guiones automáticos para no alterar el texto.

## Equipo › menos difuminado lateral en el carrusel (2026-12-03, sin commit)
- Antes: tarjetas laterales con `brightness(0.76)` y opacidad 0.88; máscara lateral `md` con degradado 2% por lado.
- Después: `brightness(0.9)` y opacidad 0.95; máscara lateral reducida a 0.5% por lado. Geometría, giro 3D, escala, foco y controles intactos. Sin tokens nuevos ni colores hardcodeados.
- Evidencia: lint, typecheck, 210/210 tests. Playwright (`team-side-fade2.mjs`) en Home y Nosotros ES, 1440 y 390: side `brightness(0.9)`/`opacity 0.95`, máscara 0.5%, foco visible 3px azul, ArrowRight cambia de slide, 0 overflow, 0 errores de consola, 0 respuestas ≥400. Capturas: `team-fade2-*-1440/390.png` en `%TEMP%/opencode`.
- Deuda: no existe `DESIGN_SYSTEM.md`; la máscara inferior de tarjetas laterales (75%) se mantiene sin cambios.

## Equipo › tarjetas grises con textura y menos fundido lateral (2026-12-03, sin commit)
- Antes: tarjetas azul (`alva-blue`) con texto papel; máscara lateral md `7%/93%` y dim de laterales 0.30.
- Después: `.folder-texture` en `globals.css` (lino diagonal con `color-mix` de `alva-blue` 4% y `alva-paper` 16%, sin hex nuevos) sobre `bg-alva-stone`; texto/links `alva-blue` (7.94:1), rol e iconos `alva-teal` (5.94:1), divisor `alva-blue/25`, avatar `ring-alva-blue/30` con offset stone. Se quitó `data-surface="dark"` para que el foco vuelva a azul sobre gris (7.94:1). Tab/flap sage intactos.
- Carrusel: máscara lateral 2%/98% y dim de laterales 0.24; sin cambios en teclado, swipe, alturas ni contador móvil.
- Evidencia: lint, typecheck, 210/210 tests. Playwright (`agent-browser`) home y about en 1440/390: fondo `rgb(193,205,207)`, textura aplicada, máscara 2%, foco 3px azul, Enter en flecha pasa a «Oziel. 9 of 9», 0 overflow, 0 errores de consola, 0 respuestas 404.
- Deuda: no existe `DESIGN_SYSTEM.md` (tokens solo en `globals.css`); warnings previos de `next/image` quality 70 y GSAP sin target; laterales siguen mostrando su mitad interior (deuda previa).

## Home › hero v2: video a la derecha del título (2026-12-04, sin commit)
- Antes: video debajo de los CTAs dentro de la columna de 8; a 1280×900 quedaba cortado por el pliegue. Columna de 4 con Prose + fórmula.
- Después: fila 1 `lg:grid-cols-12 items-center`: izquierda col-7 (eyebrow, h1, lead, CTAs `sm:flex-auto sm:flex-wrap`, sin `max-w-2xl`), derecha col-5 con `OverviewVideo` (`figure w-full`) en wrapper `data-m-i="cta"`. Fila 2: divisor `data-m="rule"`, Prose `lg:grid-cols-2` (vía `className`, Prose intacto; `max-w-[70ch]` <lg) y fórmula. Paddings/min-h/tokens sin cambios (no hizo falta). PageMotion intacto.
- Evidencia (next start, banner cookies rechazado): 1280×800 h1 325 / CTAs 527 / video 484 (es) y 474 (en); 1440×900 h1 353 / CTAs 557 / video 509. "América Latina." sin desborde (em 659px = columna). Overflow 0 en 4 viewports ×2 locales; 0 errores consola, 0 ≥400, 0 peticiones .mp4. Tab: CTA1 → CTA2 → video, outline 3px visible. Capturas: `%TEMP%\opencode\shots\hero-v2-{es,en}-{1280,1440,768,375}.png`.
- Deuda: banner de cookies (top 681 en 1280×800, 778 en 1440×900) no tapa la fila 1 en desktop, pero en 375×812 (top 541) tapa el video y en 768×1024 su parte baja; transición de ExpandingCards corta el texto en capturas (previa).
- **v3** (solo `Hero.tsx`): CTAs `size="default"` (56→48px), wrapper sin `sm:flex-auto`, botón `w-full sm:w-auto` (ancho de contenido desde sm; apilados full en móvil). Grid fila 1 pasa a 6/6 desde lg.
  - Video: 365→445 (1024), 461→560 (1280), 521→632 (1440), 501→608 (1920). Texto real de "América Latina." (Range): es 373/467/525/540 vs columna 445/560/632/608 (margen mín. 68px); en margen mín. 101px.
  - Bottoms 1280×800: h1 325, CTAs 579 es (en ES envuelven a 2 filas a 1024 y 1280) / 519 en, video 528/498; 1440×900: 353/549/536. Overflow 0, 0 errores, 0 ≥400, 0 .mp4, Tab CTA1→CTA2→video con outline 3px. Capturas `shots\hero-v3-{es,en}-{1024,1280,1440,1920,375}.png`.
- **v4** (`OverviewVideo.tsx` client, `Hero.tsx`, content): sin `controls`; un único `<button>` `absolute inset-0` (fuera del marco overflow-hidden para no recortar el anillo) alterna play/pausa, aria-label `hero.video.play/pause`; ícono 64px solo en pausa; estado sincronizado con onPlay/onPause/onEnded.
  - `hero.video.duration` eliminado (types/es/en); figcaption solo con `languageNote` (EN no lo renderiza).
  - Columna derecha `lg:translate-y-8` (no `mt`: con `items-center` el margen solo bajaría 16px y alteraría la altura de la fila).
  - Bottoms video/figcaption: es 1280×800 528/560, 1440×900 536/568; en 514/552 sin figcaption. Overflow 0, 0 errores, 0 ≥400, 0 .mp4 al cargar. Capturas `shots\hero-v4-{es,en}-{1280,1440,375}.png` + `hero-v4-es-1280-playing.png`.
- **v5 hover** (solo `OverviewVideo.tsx`): `group` pasa al wrapper `relative`; hover y `group-has-focus-visible` dan la misma pista. En pausa: círculo `bg-alva-paper` + `scale-[1.08]`, video `scale-[1.03]` (700ms `ease-(--ease-brand)`) y marco `ring-1 ring-alva-paper/0→/40`. En reproducción: sin zoom; aparece un círculo con `PauseIcon` (opacity 0→1). Scale solo bajo `motion-safe:`; `hover:` compila dentro de `@media (hover:hover)`.
  - Playwright `%TEMP%/opencode/hero-v5.mjs` (1280 y 375, normal y reduce): valores esperados, 0 errores, overflow 0, 0 .mp4 antes del play, tap táctil sin hover pegado. Riesgo: en la intro clara del video, el círculo paper casi no se ve.

## Home › mapa: rótulos fuera del mapa en móvil (2026-12-04, sin commit)
- Antes: en <640px «Empresas internacionales» y «América Latina» se dibujaban sobre la matriz de puntos y el tooltip de rutas podía quedarles encima (a 375 el tooltip llegaba a 9px del rótulo y se recortaba 6px por la derecha).
- Después (`MapCanvas.tsx`): el arte del mapa vive en un `div.relative` interno; los rótulos absolutos quedan `hidden sm:block/flex` y en `<sm` aparece una leyenda de flujo debajo del SVG (`mt-4 flex-wrap ... sm:hidden`, tokens paper/blue/green). El contenedor externo conserva `data-m="map"`, el grupo de hover y los handlers; porcentajes, tooltip y animación GSAP no cambian. Aplica a Inicio y a Por qué América Latina.
- Evidencia: lint, typecheck, 210/210 tests, build. Playwright 320/375/390/768/1280 × es/en: leyenda visible solo <640 y siempre bajo el arte, sin solape con el tooltip; ≥640 rótulos dentro como antes; overflow 0, 0 errores de consola, 0 respuestas ≥400. Hover desktop: `data-pointer=on` y spotlight opacity 1. Capturas `shots\map-v2-{es,en}-{320,375,768}.png`, `map-v2-home-375.png`, `map-v2-desktop-hover.png`.
- Deuda: a 320/375 el tooltip de ruta puede recortarse unos px por el borde derecho (previo a este cambio); el mapa sigue siendo decorativo/aria-hidden por diseño.
- Ajuste posterior (≤sm sin cambios): el rótulo de origen en desktop pasa de `right-[6%]` a `right-[2%]` para separarlo de los arcos; borde derecho a 9-11 px del mapa (1280/1440/768), sin desborde. Verificado 768/1024/1280/1440 × es/en (0 errores, 0 ≥400) y hover de las 6 rutas: ningún tooltip toca el rótulo. Captura `shots\map-v3-label-es-1280.png`. Nota: el rótulo sigue sobre la matriz de puntos/arcos por diseño.
