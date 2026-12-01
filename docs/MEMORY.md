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
- Correo destino: alvaexpansion@gmail.com (publicado en `src/lib/site.ts`, footer `mailto`; sin test dependiente). Remitente definitivo: `Alva <no-reply@alvaexpansion.com>`.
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
