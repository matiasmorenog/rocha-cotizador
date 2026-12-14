import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  approxBytesFromDataUrl,
  base64FromDataUrl,
  isRochiAttachmentMime,
  validateRochiAttachments,
  ROCHI_ATTACHMENT_MAX_BYTES,
} from "@/lib/rochi/attachments";
import { mergeAttachmentTranscript } from "@/lib/rochi/extract-attachment-text";

describe("rochi attachments", () => {
  it("accepts image and pdf MIME types", () => {
    assert.equal(isRochiAttachmentMime("image/jpeg"), true);
    assert.equal(isRochiAttachmentMime("image/png"), true);
    assert.equal(isRochiAttachmentMime("image/webp"), true);
    assert.equal(isRochiAttachmentMime("application/pdf"), true);
    assert.equal(isRochiAttachmentMime("image/gif"), false);
    assert.equal(isRochiAttachmentMime("text/plain"), false);
  });

  it("estimates base64 data URL size", () => {
    const url = "data:image/png;base64,aGVsbG8=";
    assert.equal(approxBytesFromDataUrl(url), 5);
    assert.equal(base64FromDataUrl(url), "aGVsbG8=");
  });

  it("rejects oversized and bad MIME attachments", () => {
    const tiny =
      "data:image/png;base64," + Buffer.from("hi").toString("base64");
    const bad = validateRochiAttachments([
      { mediaType: "image/gif", filename: "x.gif", url: tiny },
    ]);
    assert.equal(bad.ok, false);
    if (!bad.ok) assert.equal(bad.error.code, "bad_mime");

    const padding = Buffer.alloc(ROCHI_ATTACHMENT_MAX_BYTES + 100).toString(
      "base64",
    );
    const huge = validateRochiAttachments([
      {
        mediaType: "image/jpeg",
        filename: "big.jpg",
        url: `data:image/jpeg;base64,${padding}`,
      },
    ]);
    assert.equal(huge.ok, false);
    if (!huge.ok) assert.equal(huge.error.code, "too_large");
  });

  it("validates a small jpeg data URL", () => {
    const url =
      "data:image/jpeg;base64," + Buffer.from("fake-jpeg").toString("base64");
    const ok = validateRochiAttachments([
      { mediaType: "image/jpeg", filename: "pedido.jpg", url },
    ]);
    assert.equal(ok.ok, true);
    if (ok.ok) {
      assert.equal(ok.files[0]?.filename, "pedido.jpg");
      assert.equal(ok.files[0]?.mediaType, "image/jpeg");
    }
  });

  it("rejects more than max files", () => {
    const url =
      "data:image/png;base64," + Buffer.from("x").toString("base64");
    const many = validateRochiAttachments([
      { mediaType: "image/png", filename: "a.png", url },
      { mediaType: "image/png", filename: "b.png", url },
      { mediaType: "image/png", filename: "c.png", url },
      { mediaType: "image/png", filename: "d.png", url },
    ]);
    assert.equal(many.ok, false);
    if (!many.ok) assert.equal(many.error.code, "too_many");
  });
});

describe("mergeAttachmentTranscript", () => {
  it("prefixes OCR block and keeps admin note", () => {
    const merged = mergeAttachmentTranscript({
      userText: "Armá borrador",
      transcript: "2 kg mortadela",
      filenames: ["pedido.jpg"],
    });
    assert.match(merged, /Adjunto \(pedido\.jpg\)/);
    assert.match(merged, /2 kg mortadela/);
    assert.match(merged, /Armá borrador/);
  });

  it("works with transcript only", () => {
    const merged = mergeAttachmentTranscript({
      userText: "  ",
      transcript: "1 caja pan",
      filenames: ["a.pdf", "b.jpg"],
    });
    assert.match(merged, /Adjuntos \(a\.pdf, b\.jpg\)/);
    assert.doesNotMatch(merged, /Mensaje del admin/);
  });
});
