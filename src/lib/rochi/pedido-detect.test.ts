import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { looksLikePedidoText } from "@/lib/rochi/pedido-detect";

describe("looksLikePedidoText", () => {
  it("detects informal WhatsApp-style orders", () => {
    assert.equal(
      looksLikePedidoText(
        "hola necesito 5 kg de jamón crudo y 2 de queso tybo para mañana gracias",
      ),
      true,
    );
    assert.equal(
      looksLikePedidoText("2x mortadela\n3 kg salame\n1 caja facturas"),
      true,
    );
  });

  it("ignores short nav asks", () => {
    assert.equal(looksLikePedidoText("llevame a clientes"), false);
    assert.equal(looksLikePedidoText("cambiar contraseña"), false);
  });
});
