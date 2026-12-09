# Los Muertos Mezcal · sitio web

Sitio estático + funciones de servidor en Vercel. Sin frameworks: se publica tal cual.

## Publicar (15 minutos)
1. Sube esta carpeta a un repo nuevo en GitHub (losmuertos-mezcal).
2. En Vercel: Add New Project → importa el repo → Framework: Other → Deploy.
3. En Supabase: SQL Editor → pega `supabase/schema.sql` → Run.
4. En Vercel → Settings → Environment Variables:
   - MP_ACCESS_TOKEN = Access Token de producción de Mercado Pago (Tus integraciones → Credenciales)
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
- /api/checkout: arma el cobro en Mercado Pago con precios del servidor y guarda el pedido en `orders`.
- /api/mp-webhook: Mercado Pago avisa el pago → el pedido pasa a "nuevo" (listo para el CRM).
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
