import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapRochiNavigate,
  resolveRochiAdminSection,
  resolveRochiHighlightTarget,
} from "@/lib/rochi/navigate";

describe("resolveRochiAdminSection", () => {
  it("maps canonical keys", () => {
    assert.equal(resolveRochiAdminSection("clientes"), "clientes");
    assert.equal(resolveRochiAdminSection("nueva-cotizacion"), "nueva-cotizacion");
  });

  it("maps rioplatense / english aliases", () => {
    assert.equal(resolveRochiAdminSection("Clientes"), "clientes");
    assert.equal(resolveRochiAdminSection("cotizaciones"), "cotizaciones");
    assert.equal(resolveRochiAdminSection("nueva cotizacion"), "nueva-cotizacion");
    assert.equal(resolveRochiAdminSection("new quote"), "nueva-cotizacion");
    assert.equal(resolveRochiAdminSection("dashboard"), "dashboard");
    assert.equal(resolveRochiAdminSection("inicio"), "dashboard");
    assert.equal(resolveRochiAdminSection("listas"), "listas-precios");
    assert.equal(resolveRochiAdminSection("remitos"), "cotizaciones");
  });

  it("returns null for unknown", () => {
    assert.equal(resolveRochiAdminSection(""), null);
    assert.equal(resolveRochiAdminSection("banana"), null);
  });
});

describe("resolveRochiHighlightTarget", () => {
  it("maps password aliases", () => {
    assert.equal(resolveRochiHighlightTarget("change-password"), "change-password");
    assert.equal(resolveRochiHighlightTarget("cambiar contraseña"), "change-password");
    assert.equal(resolveRochiHighlightTarget("contrasena"), "change-password");
  });

  it("maps email and passkeys", () => {
    assert.equal(resolveRochiHighlightTarget("cambiar email"), "change-email");
    assert.equal(resolveRochiHighlightTarget("passkey"), "passkeys");
    assert.equal(resolveRochiHighlightTarget("biometria"), "passkeys");
  });

  it("maps quote and catalog anchors", () => {
    assert.equal(resolveRochiHighlightTarget("nueva cotizacion"), "new-quote");
    assert.equal(resolveRochiHighlightTarget("pegar mensaje"), "quote-from-text");
    assert.equal(resolveRochiHighlightTarget("buscar clientes"), "customers-search");
    assert.equal(resolveRochiHighlightTarget("nuevo cliente"), "customers-create");
    assert.equal(resolveRochiHighlightTarget("buscar productos"), "products-search");
    assert.equal(resolveRochiHighlightTarget("crear producto"), "products-create");
  });

  it("maps stock, quotes, lists, dashboard and ops anchors", () => {
    assert.equal(resolveRochiHighlightTarget("filtros stock"), "stock-filters");
    assert.equal(resolveRochiHighlightTarget("filtrar cotizaciones"), "quotes-filters");
    assert.equal(resolveRochiHighlightTarget("buscar cotizaciones"), "quotes-search");
    assert.equal(resolveRochiHighlightTarget("nueva lista"), "price-lists-create");
    assert.equal(resolveRochiHighlightTarget("metricas"), "dashboard-kpis");
    assert.equal(resolveRochiHighlightTarget("excel productos"), "products-excel");
    assert.equal(resolveRochiHighlightTarget("excel clientes"), "customers-excel");
    assert.equal(resolveRochiHighlightTarget("nuevo usuario"), "users-create");
    assert.equal(resolveRochiHighlightTarget("registrar pago"), "platform-payment");
  });

  it("returns null for unknown", () => {
    assert.equal(resolveRochiHighlightTarget(""), null);
    assert.equal(resolveRochiHighlightTarget("banana"), null);
  });
});

describe("mapRochiNavigate", () => {
  it("returns href for clientes", () => {
    const r = mapRochiNavigate("clientes");
    assert.ok(!("error" in r));
    assert.equal(r.href, "/admin/clientes");
    assert.equal(r.openNewQuoteModal, false);
    assert.equal(r.highlightTarget, null);
  });

  it("opens modal for nueva cotización", () => {
    const r = mapRochiNavigate("nueva cotizacion");
    assert.ok(!("error" in r));
    // "nueva cotizacion" resolves as deep target new-quote (same destination).
    assert.equal(r.openNewQuoteModal, true);
    assert.equal(r.href, "/admin/cotizaciones");
    assert.equal(r.highlightTarget, "new-quote");
  });

  it("deep-links password form from section alias", () => {
    const r = mapRochiNavigate("cambiar contraseña");
    assert.ok(!("error" in r));
    assert.equal(r.section, "configuracion");
    assert.equal(r.href, "/admin/configuracion?tab=cuenta");
    assert.equal(r.highlightTarget, "change-password");
  });

  it("applies explicit target on configuracion", () => {
    const r = mapRochiNavigate("configuracion", "change-password");
    assert.ok(!("error" in r));
    assert.equal(r.highlightTarget, "change-password");
    assert.equal(r.href, "/admin/configuracion?tab=cuenta");
  });

  it("deep-links customers search and products create", () => {
    const search = mapRochiNavigate("clientes", "customers-search");
    assert.ok(!("error" in search));
    assert.equal(search.highlightTarget, "customers-search");
    assert.equal(search.href, "/admin/clientes");

    const create = mapRochiNavigate("nuevo producto");
    assert.ok(!("error" in create));
    assert.equal(create.highlightTarget, "products-create");
    assert.equal(create.href, "/admin/productos");
  });

  it("opens quote-from-text modal target", () => {
    const r = mapRochiNavigate("pegar mensaje");
    assert.ok(!("error" in r));
    assert.equal(r.openNewQuoteModal, true);
    assert.equal(r.highlightTarget, "quote-from-text");
  });

  it("deep-links stock filters and quotes filters", () => {
    const stock = mapRochiNavigate("stock", "stock-filters");
    assert.ok(!("error" in stock));
    assert.equal(stock.href, "/admin/stock");
    assert.equal(stock.highlightTarget, "stock-filters");

    const quotes = mapRochiNavigate("filtrar cotizaciones");
    assert.ok(!("error" in quotes));
    assert.equal(quotes.href, "/admin/cotizaciones");
    assert.equal(quotes.highlightTarget, "quotes-filters");
  });

  it("maps stock module sections to stock tabs", () => {
    const r = mapRochiNavigate("desperdicios");
    assert.ok(!("error" in r));
    assert.equal(r.href, "/admin/stock?tab=desperdicios");
  });

  it("errors on unknown section", () => {
    const r = mapRochiNavigate("xyz");
    assert.ok("error" in r);
  });

  it("errors on unknown target", () => {
    const r = mapRochiNavigate("configuracion", "banana");
    assert.ok("error" in r);
  });
});
