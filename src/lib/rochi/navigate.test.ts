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
    assert.equal(r.openNewQuoteModal, true);
    assert.equal(r.href, "/admin/cotizaciones");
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

  it("errors on unknown section", () => {
    const r = mapRochiNavigate("xyz");
    assert.ok("error" in r);
  });

  it("errors on unknown target", () => {
    const r = mapRochiNavigate("configuracion", "banana");
    assert.ok("error" in r);
  });
});
