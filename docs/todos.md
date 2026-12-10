# Todos — cambios requeridos

- [x] Observaciones para pedidos (merged en `development` vía #3)
- [x] Disparos de WhatsApp al confirmar cotización (`wa.me`, número configurable en `/admin/configuracion`)
- [x] Listas de precios fijos asignables por cliente (Excel ROUND; sin descuento %)
- [x] Ajustar precios por cantidad o kg (precios 0 al pedir por cantidad)
- [x] Vercel Preview ≡ Development: **todas** las env vars (incl. `DATABASE_URL` → Neon `development` pooler, `AUTH_*`); Production aislado (`main`)
- [x] Local `.env`: Neon `development` (direct) + `SEED_TARGET=development` — **no** seed contra prod
- [ ] **Go-live:** passwords seed (admin + PINs clientes) se quedan como están hasta que el admin real diga que go-live está listo. Rotar **recién al último momento** antes del uso real en producción — no cambiar seed ni rotar nada ahora.

## IA (diferido — decisión Matías)

- [ ] **Cotización desde texto libre** — ya implementado en [PR #174](https://github.com/matiasmorenog/rocha-cotizador/pull/174) (draft, on-hold). Activación pendiente: setear `QUOTE_FROM_TEXT_ENABLED` y `AI_GATEWAY_API_KEY` en Vercel; confirmar que el modelo esté en AI Gateway Free Tier o cambiar `QUOTE_FROM_TEXT_MODEL`; definir budget de Gateway antes de prod.
- [ ] **Asistente RAG** sobre lista de precios y condiciones para responder consultas.
- [ ] **Leer adjuntos** del pedido (PDF o foto) para precargar la cotización.
- [ ] **Sugerir ítems o alternativas** cuando algo no matchea con el catálogo.
- [ ] **Redactar el mail** de respuesta con la cotización.
