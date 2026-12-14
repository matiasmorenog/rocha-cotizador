import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  estimateDataUrlBytes,
  isRochiImageMediaType,
  validateRochiAttachmentParts,
} from "@/lib/rochi/attachments";

describe("isRochiImageMediaType", () => {
  it("accepts jpeg/png/webp", () => {
    assert.equal(isRochiImageMediaType("image/jpeg"), true);
    assert.equal(isRochiImageMediaType("image/png"), true);
    assert.equal(isRochiImageMediaType("image/webp"), true);
  });

  it("rejects pdf and others", () => {
    assert.equal(isRochiImageMediaType("application/pdf"), false);
    assert.equal(isRochiImageMediaType("image/gif"), false);
  });
});

describe("estimateDataUrlBytes", () => {
  it("estimates base64 payload", () => {
    // "hi" -> aGk=
    const url = "data:image/png;base64,aGk=";
    assert.equal(estimateDataUrlBytes(url), 2);
  });

  it("returns null for non-data URLs", () => {
    assert.equal(estimateDataUrlBytes("https://example.com/a.png"), null);
  });
});

describe("validateRochiAttachmentParts", () => {
  it("allows empty", () => {
    const r = validateRochiAttachmentParts([{ type: "text" }]);
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.images.length, 0);
  });

  it("rejects pdf with clear message", () => {
    const r = validateRochiAttachmentParts([
      {
        type: "file",
        mediaType: "application/pdf",
        url: "data:application/pdf;base64,aaa",
      },
    ]);
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.error, /PDF/i);
  });

  it("accepts jpeg data url", () => {
    const r = validateRochiAttachmentParts([
      {
        type: "file",
        mediaType: "image/jpeg",
        url: "data:image/jpeg;base64,aGk=",
        filename: "pedido.jpg",
      },
    ]);
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.images.length, 1);
  });
});
