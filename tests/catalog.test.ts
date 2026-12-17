import { test } from "node:test";
import assert from "node:assert/strict";
import { facebookLink, phoneHref } from "../src/lib/contact";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import {
  putFile,
  readFile,
  mediaResponse,
  removePart,
} from "../src/lib/storage";
import { uploadFileParts, partSize } from "../src/lib/upload-client";

test("contact links allow shop URLs, hide placeholders and unsupported destinations", () => {
  assert.equal(phoneHref("089-000-1234"), "tel:0890001234");
  assert.equal(phoneHref("+66 89 000 1234"), "tel:+66890001234");
  for (const s of ["", "02-000-2465", "abc", "12"])
    assert.equal(phoneHref(s), "");
  for (const s of [
    "",
    "https://example.org/",
    "https://facebook.com.example.org/shop",
    "https://facebook.com/l.php?u=example",
    "http://facebook.com/page",
  ])
    assert.equal(facebookLink(s), "");
  for (const s of [
    "https://m.me/shop",
    "https://www.facebook.com/shop",
    "https://facebook.com/profile.php?id=123",
  ])
    assert.equal(facebookLink(s), s);
});

test("large models split before reaching Vercel", async (t) => {
  const sizes: number[] = [];
  t.mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => {
    const form = init.body as FormData;
    sizes.push((form.get("file") as File).size);
    return Response.json({ received: true });
  });
  const file = new File([new Uint8Array(2 * partSize + 9)], "model.glb");
  assert.equal((await uploadFileParts(file, "models")).ok, true);
  assert.deepEqual(sizes, [partSize, partSize, 9]);
});

test("private B2 bucket adapter uses expected keys and streams public images (mock SDK)", async (t) => {
  Object.assign(process.env, {
    B2_ENDPOINT: "https://s3.us-west-004.backblazeb2.com",
    B2_BUCKET: "test",
    B2_KEY_ID: "test",
    B2_APPLICATION_KEY: "test",
  });
  const key = "products/test.png";
  const bytes = Buffer.from("fixture");
  const calls: string[] = [];
  t.mock.method(
    S3Client.prototype,
    "send",
    async (cmd: PutObjectCommand | GetObjectCommand | DeleteObjectCommand) => {
      assert.equal(cmd.input.Bucket, "test");
      assert.equal(cmd.input.Key, key);
      calls.push(cmd.constructor.name);
      if (cmd instanceof PutObjectCommand)
        assert.deepEqual(cmd.input.Body, bytes);
      return {
        Body: {
          transformToByteArray: async () => bytes,
          transformToWebStream: () => new Response(bytes).body,
        },
      };
    },
  );
  await putFile(key, bytes);
  assert.deepEqual(await readFile(key), bytes);
  const res = await mediaResponse(key, false);
  assert.equal(res.headers.get("content-type"), "image/png");
  assert.equal(await res.text(), "fixture");
  await removePart(key);
  assert.deepEqual(calls, [
    "PutObjectCommand",
    "GetObjectCommand",
    "GetObjectCommand",
    "DeleteObjectCommand",
  ]);
});
