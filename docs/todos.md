# Todos — cambios requeridos

- [x] Observaciones para pedidos (merged en `development` vía #3)
- [x] Disparos de WhatsApp al confirmar cotización (`wa.me`, número configurable en `/admin/configuracion`)
- [x] Listas de precios fijos asignables por cliente (Excel ROUND; sin descuento %)
- [x] Ajustar precios por cantidad o kg (precios 0 al pedir por cantidad)
- [x] Vercel Preview ≡ Development: **todas** las env vars (incl. `DATABASE_URL` → Neon `development` pooler, `AUTH_*`); Production aislado (`main`)
- [x] Local `.env`: Neon `development` (direct) + `SEED_TARGET=development` — **no** seed contra prod
- [ ] **Después del release de dic-2026:** quitar `BusinessSettings.orderCutoffHourAr` del schema y dropear la columna en Neon `main` + `development` (quedó solo para que el build anterior de prod no se rompa durante el deploy; sin uso desde #186).
- [ ] **Go-live:** passwords seed (admin + PINs clientes) se quedan como están hasta que el admin real diga que go-live está listo. Rotar **recién al último momento** antes del uso real en producción — no cambiar seed ni rotar nada ahora.

## IA / Rochi

- [x] **Cotización desde texto libre** — merged vía [#174](https://github.com/matiasmorenog/rocha-cotizador/pull/174); Rochi v1 (#176) lo reutiliza con `prepareQuoteDraft`. Activación: `QUOTE_FROM_TEXT_ENABLED` / `ROCHI_ENABLED` + `AI_GATEWAY_API_KEY`; modelo Free Tier o override; budget Gateway antes de prod.
- [ ] **Leer adjuntos** del pedido (PDF o foto) para precargar la cotización. (stack #180 fotos; PDF diferido)
- [ ] **Sugerir ítems o alternativas** cuando algo no matchea con el catálogo. (stack #182 on #180)
- [ ] **Asistente RAG** precios/condiciones — tool Q&A (`product_price` / `customer_terms`); embeddings solo si aparece corpus de condiciones. (stack #3 on #182)
