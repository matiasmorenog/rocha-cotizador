import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapRochiNavigate,
  resolveRochiAdminSection,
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

describe("mapRochiNavigate", () => {
  it("returns href for clientes", () => {
    const r = mapRochiNavigate("clientes");
    assert.ok(!("error" in r));
    assert.equal(r.href, "/admin/clientes");
    assert.equal(r.openNewQuoteModal, false);
  });

  it("opens modal for nueva cotización", () => {
    const r = mapRochiNavigate("nueva cotizacion");
    assert.ok(!("error" in r));
    assert.equal(r.openNewQuoteModal, true);
    assert.equal(r.href, "/admin/cotizaciones");
  });

  it("errors on unknown section", () => {
    const r = mapRochiNavigate("xyz");
    assert.ok("error" in r);
  });
});
