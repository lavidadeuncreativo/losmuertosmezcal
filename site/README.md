# Los Muertos Mezcal · sitio web

Sitio estático + funciones de servidor en Vercel. Sin frameworks: se publica tal cual.

## Publicar (15 minutos)
1. Sube esta carpeta a un repo nuevo en GitHub (losmuertos-mezcal).
2. En Vercel: Add New Project → importa el repo → Framework: Other → Deploy.
3. En Supabase: SQL Editor → pega `supabase/schema.sql` (está en la raíz del repo, fuera de la carpeta pública) → Run.
4. En Vercel → Settings → Environment Variables:
   - STRIPE_SECRET_KEY = llave secreta de Stripe (Developers → API keys). Empieza con sk_test_ en pruebas y sk_live_ en real.
   - STRIPE_WEBHOOK_SECRET = secreto del webhook (Developers → Webhooks → tu destino → Signing secret, empieza con whsec_)
   - SHIPPING_MXN = opcional, tarifa fija de envío en pesos. Si no existe, el envío no se cobra en línea y se confirma por aparte.
   - SHIPPING_FREE_FROM = opcional, subtotal desde el que el envío es gratis
   - MP_ACCESS_TOKEN = opcional, solo si se quiere usar Mercado Pago en lugar de Stripe (si existe STRIPE_SECRET_KEY, manda Stripe)
   - PRICE_BLANCA = precio en MXN de la Etiqueta Blanca
   - PRICE_NEGRA = precio en MXN de la Etiqueta Negra
   - PRICE_CERAMICA = precio en MXN de la cerámica personalizada
   - SUPABASE_URL = URL del proyecto
   - SUPABASE_SERVICE_ROLE_KEY = service role key (nunca en el navegador)
   - SITE_URL = https://losmuertosmezcal.mx
   - MP_WEBHOOK_SECRET = clave secreta del webhook de Mercado Pago (valida que el aviso de pago sea real)
   - ANTHROPIC_API_KEY = llave de la API de Claude para el asistente (console.anthropic.com). Sin ella, el asistente funciona en modo guiado.
   - ASSISTANT_MODEL = opcional, por defecto claude-haiku-5-5
   - SHIP_ORIGINS = opcional, JSON con los orígenes de envío (privado; si no existe se usa api/_negocio.js)
5. En `assets/js/config.js`: número de WhatsApp y los mismos precios (para mostrarlos).
6. Vercel → Analytics → Enable (Web Analytics, sin cookies). Ya está conectado en el código.
7. Redeploy. Prueba una compra real de $1 con un producto de prueba antes de anunciar.
8. Dominio: Vercel → Domains → losmuertosmezcal.mx → copia los registros DNS a Wix (sin tocar los MX del correo).

## Qué hace cada cosa
- /api/checkout: arma el cobro en Stripe Checkout con precios del servidor (pide dirección de entrega y teléfono; tarjeta y OXXO) y guarda el pedido en `orders`.
- /api/stripe-webhook: Stripe avisa el pago → el pedido pasa a "nuevo" con nombre, correo, teléfono y dirección. OXXO queda "pendiente_pago" hasta que se acredita.
  Eventos a activar: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired
- /api/estado: la página de gracias consulta si el pago quedó o está pendiente en OXXO (y muestra la ficha).
- /api/mp-webhook: respaldo si se usa Mercado Pago.
- /api/expediente: guarda historias del concurso en `expedientes` con folio.
- /api/subscribe: newsletter en `subscribers`.
- /api/asistente: contesta preguntas abiertas del asistente con Claude y devuelve acciones (agregar, carrito, personalizar, cotizar, WhatsApp). Límite de 30 mensajes por persona cada 10 minutos.
- api/_negocio.js: datos internos (paquetería y orígenes de envío). No se publica ni se muestra al cliente.
- Redirecciones 301 de las URLs viejas de Wix en vercel.json (productos, blog, envíos, FAQ, contacto).
- Sin variables configuradas, el sitio funciona y avisa amablemente; el carrito ofrece WhatsApp.

## Estructura del código (v4)
- `build/data.py`: todos los copys y datos (productos, etapas, confianza, preguntas, Entre Vivos y Muertos, avisos)
- `build/components.py`: piezas comunes (barra de avisos, header, menú, carrito, edad, footer)
- `build/sections.py`: cada sección del inicio como función (hero, manifiesto, etiquetas, cerámica, trayecto, confianza, EVYM)
- `build/svg.py`: dibujos de línea (diagramas, botella blanca y negra, cerámica, trazo de aerosol)
- `build/build.py`: arma las páginas. Uso: `python3 build/build.py`
- `assets/js/config.js`: precios, WhatsApp, links de Spotify/YouTube y datos de producto
- `assets/js/core.js`, `fx.js`, `shop.js`, `forms.js`: lógica separada por responsabilidad


## Cupón de próxima compra, envíos y base de datos (v24)
- Cada pago confirmado genera un código único `LM-XXXXXX` de 10% para la siguiente compra (tabla `cupones`, de un solo uso). Cambia el porcentaje con `NEXT_PURCHASE_PCT`.
- Ya no hay código público de bienvenida. Promociones manuales opcionales: `DISCOUNT_CODES="NAVIDAD15:15"`.
- Envío por zona por defecto: 1 $170 · 2 $220 · 3 $270 · 4 $310 · 5 $350 (gratis desde $1,250). Cámbialo con `SHIPPING_ZONES`.
- `/api/ping` corre una vez al día (vercel.json → crons) para que Supabase gratis no se pause.
- Variables que pega la persona dueña (son secretas): `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_WEBHOOK_SECRET`.

## Publicar gratis en Cloudflare Pages
- Conectar el repo en Cloudflare → Workers & Pages → Create → Pages → Connect to Git.
- Build command: `node cf/build.mjs` · Build output directory: `dist` · Root directory: vacío.
- Las funciones están en `functions/api/[[path]].js` y usan el mismo código de `site/api` (adaptador req/res).
- `wrangler.toml` activa `nodejs_compat`. Las variables secretas se pegan en Settings → Variables and Secrets.
- La revisión diaria de Supabase corre con GitHub Actions (`.github/workflows/ping.yml`).

## v25 · Panel de pedidos (/panel) y seguimiento (/pedido)
- Entrar: losmuertosmezcal.mx/panel con la contraseña `PANEL_PASSWORD` (Secret en Cloudflare, mínimo 10 caracteres). Cambiarla cierra todas las sesiones.
- Qué hace: lista de pedidos por estado, ficha con datos del comprador, estados (Nuevo → Preparando → Enviado → Entregado, o Cancelado), paquetería y guía, fotos de guía y paquete (se achican en el teléfono y se guardan en Supabase Storage, bucket privado `envios`), nota interna, historial y mensajes de WhatsApp listos para mandar con un toque (wa.me, $0).
- El cliente ve su pedido en /pedido?t=TOKEN (liga privada por pedido): estado, guía, rastreo y fotos. Nunca ve dirección, correo, teléfono ni pago.
- Base de datos: correr el bloque "v25" de supabase/schema.sql una vez.
- Código: site/api/panel.js, pedido.js, foto.js, _panel.js · assets/js/panel.js, pedido.js · assets/css/panel.css.

## v26 · Panel fase 2
- Secciones nuevas en /panel: Ventas manuales, Inventario, Tablero y Reseñas.
- Inventario (tabla `inventario_movs`): Etiqueta Negra, Etiqueta Blanca, Espadín sin marbete y botella de cerámica. Cada pedido pagado en la página descuenta solo (una vez); cancelar un pedido pagado regresa las botellas; anular una venta manual también.
- Ventas manuales (tabla `ventas_manuales`): conocidos, eventos y Espadín sin marbete ($500 sugerido). Nunca aparecen en la página.
- Tablero: vendido por periodo, ticket promedio, botellas por producto, alerta de pocas existencias (5 o menos), gráfica de 12 semanas y descargas CSV (pedidos, clientes, ventas).
- Reseñas: las nuevas llegan como "por revisar"; al publicarlas aparecen solas en la página (/api/resenas) y recalculan la calificación.
- Base de datos: correr el bloque "v26" de supabase/schema.sql una vez.


## v27 · Tienda a pantalla completa, panel con clientes y estrategia
- Inicio: las reseñas van justo después de "En México nos tomamos una copa…"; la tienda (Blanca, Negra, Cerámica y Kits) llena la sección con la foto de cada producto y cambia sola cada 8 s hasta que alguien toca una pestaña. Los kits se cotizan en una ventanita (mismo formulario de WhatsApp).
- Liga directa para pedir reseña: `losmuertosmezcal.mx/?resena=negra` abre el formulario con el producto elegido.
- Favicon e íconos: el sello Logo_Digital_LMM.svg tal cual.
- Panel: Inicio en una sola vista (números con línea chica, ventas por día/semana/mes, qué se vende, dónde y cuándo compran, pedidos en curso, bodega, mejores clientes, reseñas y lo último que pasó). Barra de abajo estilo iOS (se arrastra y se encoge al bajar), cambio de pantalla con desenfoque, teclas 1 a 6.
- Clientes: se juntan pedidos de la página y ventas manuales por WhatsApp, correo o nombre. Reglas de "A quién escribirle hoy": 2 a 8 días después de entregar (¿cómo llegó?), 1 a 4 semanas (pedir reseña), cupón sin usar (máx. una vez al mes), 2 a 8 meses sin comprar. "Saltar" lo pospone 14 días (45 en recompra). Campañas de temporada (San Valentín, 10 de mayo, Día del Padre, Muertos, Navidad, Año Nuevo).
- Cupones desde el panel (5 a 30%), se guardan en `cupones` y funcionan al pagar en la página.
- Migración v27 (aplicada): tablas `crm_toques` (mensajes mandados y recordatorios saltados) y `crm_notas` (nota por cliente).

## Correos automáticos (Resend)
- `site/api/_correo.js`: confirmación al cliente al pagar (productos, liga de seguimiento y cupón), aviso "ya va en camino" al marcar Enviado (una sola vez, con guía), y aviso de pedido nuevo a `ADMIN_EMAIL`.
- Variables en `wrangler.toml`: `MAIL_FROM`, `MAIL_REPLY_TO`, `ADMIN_EMAIL` (varios separados por coma). Secret en Cloudflare: `RESEND_API_KEY`. Sin la clave no se manda nada y todo sigue funcionando.
- Dominio en Resend: losmuertosmezcal.mx con registros en el subdominio de envío; el correo Titan (MX y SPF del dominio raíz) no se toca.
- Formularios: suscripción (bienvenida solo la primera vez), cotizaciones (aviso a ADMIN_EMAIL con botón de WhatsApp + acuse al cliente), Expedientes (aviso + folio al autor) y reseñas nuevas (aviso para revisarlas en el panel).
- Panel: botones para mandar o reenviar correos desde la ficha del pedido, con doble confirmación si ya se mandó. Ventas muestra pedidos de la página y ventas manuales juntos. En celular la ficha se cierra con el gesto de atrás.
- Inicio: se quitó el banner "Que no falte en la ofrenda"; la tira "Así se brinda" vive en el cierre, junto a "Para todo mal, mezcal".
- Reporte semanal: `site/api/_reporte.js` arma ventas de la semana contra la anterior, pendientes, lo que entró, bodega y recomendaciones (reglas sobre los datos). `.github/workflows/reporte-semanal.yml` hace POST a `/api/reporte` cada lunes 9 a.m. CDMX; el endpoint solo manda a ADMIN_EMAIL y como máximo una vez cada 6 días (registro en crm_toques, tipo `reporte`). En el panel, Inicio → "Mandarme el reporte semanal ahora".
