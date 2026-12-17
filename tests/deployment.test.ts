import { test } from "node:test";
import assert from "node:assert/strict";
import { b2Settings, siteOrigin } from "../src/lib/deployment.mjs";

test("B2 accepts the dashboard hostname and always uses HTTPS", () => {
  const host = "s3.us-west-004.backblazeb2.com";
  for (const value of [host, `https://${host}/`]) {
    assert.deepEqual(b2Settings(value), {
      region: "us-west-004",
      endpoint: `https://${host}`,
    });
  }
  for (const value of [undefined, `http://${host}`, host + "/bucket", host + ".example.org"]) {
    assert.equal(b2Settings(value), null);
  }
});

test("explicit site URL overrides the Vercel production domain", () => {
  assert.equal(siteOrigin("", "shop.vercel.app"), "https://shop.vercel.app");
  assert.equal(siteOrigin("https://shop.example", "shop.vercel.app"), "https://shop.example");
  assert.equal(siteOrigin(undefined, undefined), "");
});
