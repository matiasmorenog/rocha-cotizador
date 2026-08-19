# Release 2026-08 — Stock (mermas/consumibles), staff roles, superuser

Release PR: `development` → `main` (draft until ready).

**Scope:** ~56 commits on `development` since last prod deploy (`main` @ sidebar hotfix).  
**Data policy for this release:** no bulk seed of users, products, or stock sample data — Rocha loads catalog/PINs/modules themselves.

---

## Pre-release checklist

### Code / git

- [ ] Uncommitted work on `feat/stock-mermas-staff-roles` (superuser preview, API auth enforcement) committed and merged to `development` **or** explicitly deferred from this release
- [ ] `development` green: `npm run typecheck` + `npm run lint`
- [ ] Open **draft** release PR `development` → `main` (`gh pr create --draft --base main --head development`)
- [ ] Do **not** mark PR ready until prod DB steps below are done (schema gate fails if drift)

### Vercel env (Production)

- [ ] `PLATFORM_OWNER_EMAIL` set (developer email; singleton superuser — see § Superuser)
- [ ] Existing: `DATABASE_URL` (Neon `main` pooler), `AUTH_SECRET`, `AUTH_URL`, VAPID trio
- [ ] Optional but recommended: `REVALIDATE_SECRET` (post-script cache purge)
- [ ] GitHub Actions: `DATABASE_URL_PRODUCTION` (Neon `main` **direct**, no `-pooler`) for schema gate

### Neon prod schema (needs explicit user sí before execute)

- [ ] `prisma db push` against Neon **main** direct (`ep-cool-mud-a6k5vosf`, **no** `-pooler`)
- [ ] `DATABASE_URL=<neon-main-direct> npm run db:check-sync` → green
- [ ] **Do not** use local `.env` (Neon `development`) for prod push

### Data migrations (after schema push, before or right after deploy)

- [ ] `migrate-customer-name-notes.ts` on prod — splits `(nota)` from `Customer.name` → `nameNote` (see § Scripts gap)
- [ ] Superuser bootstrap — prefer login auto-promote + `PLATFORM_OWNER_EMAIL`; script optional (see § Superuser)
- [ ] **Do not** run: `db:seed`, `seed-stock-sample`, PIN reset, product upsert seeds

### Post-deploy

- [ ] Actions `deploy-production` green (schema gate + smoke + cache revalidate)
- [ ] Smoke: health, homepage, admin login, staff nav, stock tabs (empty OK), superuser `/admin/plataforma`
- [ ] Hard refresh (Cmd/Ctrl+Shift+R) if admin chrome looks wrong
- [ ] Rocha: enable `CustomerModuleAccess` per branch, load stock catalog via admin (not scripts)

---

## Schema delta — Neon `main` (prod) needs

Compare: `git diff origin/main..origin/development -- prisma/schema.prisma`

All changes are **additive** (safe `db push`, no `--accept-data-loss` expected).

### Enums

| Enum | Change |
|------|--------|
| `UserRole` | Add `QUOTES`, `STOCK`, `SUPERUSER` |
| `CustomerModule` | **New:** `MERMAS`, `CONSUMABLES` |

### `User` (alter)

| Column | Type | Default | Notes |
|--------|------|---------|-------|
| `canQuotes` | `Boolean` | `false` | Staff capability |
| `canStock` | `Boolean` | `false` | Staff capability |
| `active` | `Boolean` | `true` | Deactivate staff without delete |
| `isSuperuser` | `Boolean` | `false` | Legacy flag; prefer `role = SUPERUSER` |

Existing prod columns (`inAppNotificationsEnabled`, etc.) unchanged.

### `Customer` (alter)

| Column | Type | Notes |
|--------|------|-------|
| `nameNote` | `String?` | Admin-only aclaración; run name migration on prod data |

### New tables

| Model | Purpose |
|-------|---------|
| `CustomerModuleAccess` | Per-customer MERMAS / CONSUMABLES toggles |
| `MermaEntry` + `MermaLine` | Daily merma recount (linked to `Product`, not a separate stock catalog) |
| `ConsumableCount` + `ConsumableCountLine` | Daily consumables recount |
| `SubscriptionPayment` | Monthly SaaS fee tracking (superuser `/admin/plataforma`) |

### Relations only (no new Product columns)

- `Product` → `mermaLines`, `consumableCountLines`

### Not in prod schema (no migration needed)

- **`StockItem` / `StockEntry` catalog models** — existed only on dev branch during iteration; **dropped before merge**. Prod never had them. Stock uses `MermaEntry`/`ConsumableCount` + existing `Product` rows.

### Already on prod (`main`) — no action this release

These landed in earlier releases; included in current prod schema:

- `PushSubscription`, `AdminInboxItem`
- `Quote.deliveryDate`
- `PriceList` / `PriceListItem`, `Customer.priceListId`
- `Product.allowsUnitOrder`, `QuoteItem.orderByUnit`
- `BusinessSettings`

---

## Scripts reference

Guard summary:

- **`assertSafeDestructiveDb`** — refuses Neon `main` always; requires `SEED_TARGET=development` or `ALLOW_DESTRUCTIVE_DB=1`
- **`CONFIRM_PROD_*` scripts** — explicit prod opt-in + direct URL check

| Script | Purpose | Prod-safe? | Command |
|--------|---------|------------|---------|
| `migrate-customer-name-notes.ts` | Split `(nota)` from customer names | **Blocked** by guard — needs prod variant or manual admin edits | Dev: `SEED_TARGET=development npx tsx scripts/migrate-customer-name-notes.ts` |
| `bootstrap-superuser.ts` | Create/migrate singleton SUPERUSER | **Blocked** on prod — use login + env instead (§ Superuser) | Dev: `SEED_TARGET=development npx tsx scripts/bootstrap-superuser.ts` |
| `seed-stock-sample.ts` | Sample mermas/consumibles rows | **No** — dev only | `SEED_TARGET=development npx tsx scripts/seed-stock-sample.ts` |
| `prisma/seed.ts` | Full Excel + admin + PINs | **No** — never prod | `SEED_TARGET=development npm run db:seed` |
| `reset-pins-from-code.ts` | Regenerate all customer PINs | **No** | `SEED_TARGET=development npx tsx scripts/reset-pins-from-code.ts` |
| `upsert-zero-price-products.ts` | Import missing unit-order SKUs from Excel | **No** (dev guard) | `SEED_TARGET=development npx tsx scripts/upsert-zero-price-products.ts` |
| `prod-backfill-price-lists.ts` | One-shot PriceList backfill | Prod if needed — **likely already ran** | `CONFIRM_PROD_BACKFILL=1 DATABASE_URL='…ep-cool-mud…direct…' npx tsx scripts/prod-backfill-price-lists.ts` |
| `prod-upsert-unit-order-skus.ts` | Upsert 12 yellow LPM SKUs | Prod if needed — **likely already ran** | `CONFIRM_PROD_BACKFILL=1 DATABASE_URL='…' npx tsx scripts/prod-upsert-unit-order-skus.ts` |
| `normalize-customer-phones.ts` | Format phone numbers | Dev only (guard) | `SEED_TARGET=development npx tsx scripts/normalize-customer-phones.ts` |
| `migrate-customer-emails.ts` | Move `@` from phone → email | Dev only | `SEED_TARGET=development npx tsx scripts/migrate-customer-emails.ts` |
| `clean-customer-phones.ts` | Split phone/contact in name | Dev only | `SEED_TARGET=development npx tsx scripts/clean-customer-phones.ts` |
| `flag-unit-order-products.ts` | Set `allowsUnitOrder` on SKU list | **No guard** — avoid on prod unless intentional | `npx tsx scripts/flag-unit-order-products.ts` |
| `wipe-quotes-reset-remito.ts` | Delete all quotes | Destructive — explicit confirm | `CONFIRM_WIPE_QUOTES=1 TARGET=production DATABASE_URL='…' npx tsx scripts/wipe-quotes-reset-remito.ts` |
| `create-quotes-002-003.ts` | Dev fixture quotes | **No** | `SEED_TARGET=development npx tsx scripts/create-quotes-002-003.ts` |
| `check-schema-sync.sh` | Schema gate | Read-only check | `DATABASE_URL='…ep-cool-mud…direct…' npm run db:check-sync` |
| `post-deploy-cache.sh` | Cache purge | Ops (Actions runs automatically) | See `DEPLOY.md` |
| `revalidate-app-cache.ts` | POST `/api/revalidate` | Safe | Called by scripts; needs `REVALIDATE_SECRET` + `AUTH_URL` |

### Scripts gap — prod name-note migration

`migrate-customer-name-notes.ts` uses `assertSafeDestructiveDb()` and **cannot** target Neon `main`. Options before/after release:

1. **Recommended:** add a prod-safe wrapper (pattern: `CONFIRM_PROD_MIGRATION=1` + host check like `prod-backfill-price-lists.ts`)
2. **Workaround:** edit customers in admin UI (name + aclaración fields)
3. **Defer:** app works with unsplit names; `nameNote` stays null until migrated

Track in release PR checklist.

### Superuser bootstrap (prod)

1. Set `PLATFORM_OWNER_EMAIL` in Vercel **Production** (and Preview if testing).
2. Ensure a `User` row exists for that email (existing `admin@rocha.com` or create via `/admin/usuarios`).
3. On first admin login, `ensureSuperuserRole()` in `src/lib/auth.ts` promotes matching email to `SUPERUSER`.
4. `scripts/bootstrap-superuser.ts` is for **dev Neon only** — do not run against prod.

If owner email is **new** (no User row): create staff user in admin UI first, then login once.

---

## Recommended release order

1. **Merge pending code** — superuser preview / API enforcement → `development` (if shipping in this release).
2. **Verify dev** — typecheck, lint, smoke on Preview (`rocha-cotizador-dev`).
3. **Vercel Production env** — add/confirm `PLATFORM_OWNER_EMAIL`; confirm `DATABASE_URL_PRODUCTION` in GitHub Actions.
4. **Prod schema push** (user sí required):
   ```bash
   DATABASE_URL="postgresql://USER:PASS@ep-cool-mud-a6k5vosf.us-west-2.aws.neon.tech/neondb?sslmode=require" \
     npx prisma db push
   DATABASE_URL="…same…" npm run db:check-sync
   ```
5. **Prod data migration** — customer name split (when prod-safe script exists or manual); **not** seed/stock sample.
6. **Draft release PR** `development` → `main`; complete PR template Release section.
7. **Mark PR ready** → wait for `lint-and-typecheck` green.
8. **Merge** (user sí) → Actions `deploy-production` (schema gate + smoke + cache).
9. **Post-release smoke** — see checklist above + `DEPLOY.md` § Smoke test producción.
10. **Rocha ops** — load products/stock catalog, enable modules per customer, create staff users (`QUOTES`/`STOCK` roles), test mermas/consumibles flows.

---

## Post-release verification

| Area | Check |
|------|-------|
| Health | `GET /api/health` → `{ "ok": true }` |
| Auth | Admin login; staff roles see correct nav (quotes vs stock) |
| Superuser | `/admin/plataforma` loads for `PLATFORM_OWNER_EMAIL` user |
| Customers | `nameNote` visible in admin; names without trailing `(…)` if migration ran |
| Stock | Mermas / Consumibles tabs; module-gated customers; empty state OK until Rocha loads data |
| Cotizaciones | Unaffected; delivery date, remito, Web Push still work |
| Cache | Admin lists fresh after deploy (Actions runs post-deploy cache) |

---

## Blocked on user confirmation

| Step | Why |
|------|-----|
| `db push` Neon **main** | Hard rule — explicit sí in chat (`no-prod-db-without-confirm.mdc`) |
| Merge `development` → `main` | User gives final merge sí after checks green |
| Prod name-note script | Needs prod-safe script or manual ops decision |
| Password/PIN rotation | Last-moment go-live only (`DEPLOY.md` § Go-live) |

---

## Rollback

- Code: `vercel rollback` or promote previous green deployment (`DEPLOY.md`).
- Schema: rollback code alone does **not** undo new tables/columns. Additive schema is forward-compatible; revert code only if new routes break.

Refs: [`DEPLOY.md`](../DEPLOY.md), [`docs/ci.md`](ci.md), [`.cursor/rules/neon-prod-parity.mdc`](../.cursor/rules/neon-prod-parity.mdc).
