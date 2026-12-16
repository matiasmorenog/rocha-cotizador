import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapRochiCustomerNavigate,
  resolveRochiCustomerSection,
} from "@/lib/rochi/customer-navigate";

describe("resolveRochiCustomerSection", () => {
  it("maps customer aliases", () => {
    assert.equal(resolveRochiCustomerSection("Cotizar"), "cotizar");
    assert.equal(resolveRochiCustomerSection("mis pedidos"), "remitos");
    assert.equal(resolveRochiCustomerSection("cambiar contraseña"), "cuenta");
    assert.equal(resolveRochiCustomerSection("mermas"), "desperdicios");
  });

  it("does not know admin sections", () => {
    assert.equal(resolveRochiCustomerSection("clientes"), null);
    assert.equal(resolveRochiCustomerSection("listas de precios"), null);
    assert.equal(resolveRochiCustomerSection("usuarios"), null);
    assert.equal(resolveRochiCustomerSection("/admin"), null);
  });
});

describe("mapRochiCustomerNavigate", () => {
  it("only returns customer routes", () => {
    for (const s of ["inicio", "cotizar", "remitos", "cuenta"]) {
      const r = mapRochiCustomerNavigate(s, []);
      assert.ok("href" in r);
      assert.ok(!r.href.startsWith("/admin"));
    }
  });

  it("rejects admin targets", () => {
    assert.ok("error" in mapRochiCustomerNavigate("admin", []));
    assert.ok("error" in mapRochiCustomerNavigate("dashboard", []));
  });

  it("gates stock tabs by modules", () => {
    assert.ok("error" in mapRochiCustomerNavigate("stock", []));
    assert.ok("error" in mapRochiCustomerNavigate("consumibles", ["DESPERDICIOS"]));
    assert.deepEqual(mapRochiCustomerNavigate("stock", ["DESPERDICIOS"]), {
      href: "/stock?tab=desperdicios",
      label: "Stock",
    });
    assert.deepEqual(
      mapRochiCustomerNavigate("stock", ["DESPERDICIOS", "ACTIVOS"]),
      { href: "/stock", label: "Stock" },
    );
  });
});
