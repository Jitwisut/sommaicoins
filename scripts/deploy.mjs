import { b2Settings, siteOrigin } from "../src/lib/deployment.mjs";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

function requireValue(test, message) {
  if (!test) throw new Error(message);
}
function neonURL(value, pooled) {
  const url = URL.parse(value || "");
  requireValue(
    url &&
      url.protocol === "postgresql:" &&
      url.hostname.endsWith(".neon.tech") &&
      url.hostname.includes("-pooler.") === pooled &&
      url.password &&
      ["require", "verify-full"].includes(url.searchParams.get("sslmode")),
    pooled
      ? "Use the pooled Neon DATABASE_URL with TLS"
      : "Use the direct Neon DIRECT_URL with TLS",
  );
  return url;
}
function run(program, args, env) {
  const result = spawnSync(program, args, {
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  requireValue(result.status === 0, "Database setup stopped");
}
async function main() {
  const mode = process.argv[2];
  if (mode === "build" && !process.env.VERCEL) return;
  const env =
    mode === "build"
      ? process.env
      : parseEnv(readFileSync(".env.deploy.local", "utf8"));
  const pooled = neonURL(env.DATABASE_URL, true);
  if (mode === "init" || mode === "admin") {
    const direct = neonURL(env.DIRECT_URL, false);
    requireValue(
      direct.hostname === pooled.hostname.replace("-pooler.", ".") &&
        direct.pathname === pooled.pathname,
      "DIRECT_URL and DATABASE_URL must point to the same Neon database",
    );
    const { z } = await import("zod");
    const email = env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    requireValue(z.string().email().safeParse(email).success, "Invalid SEED_ADMIN_EMAIL");
    const password = env.SEED_ADMIN_PASSWORD;
    requireValue(
      password?.length >= 16 && password.length <= 128,
      "Set SEED_ADMIN_PASSWORD to 16–128 characters in .env.deploy.local",
    );
    if (mode === "admin") {
      const { hashPassword } = await import("../src/lib/password.ts");
      const db = new PrismaClient({ datasourceUrl: env.DIRECT_URL });
      try {
        const passwordHash = hashPassword(password);
        await db.$transaction(async (tx) => {
          requireValue(await tx.product.count(), "Expected an existing catalog");
          requireValue(!(await tx.user.count()), "Users already exist. No changes made.");
          await tx.user.create({
            data: { email, passwordHash, fullName: "ผู้ดูแลร้าน", role: "ADMIN" },
          });
        }, { isolationLevel: "Serializable" });
        console.log("First admin created. Catalog unchanged.");
      } finally {
        await db.$disconnect();
      }
      return;
    }
    const dbEnv = { DATABASE_URL: env.DIRECT_URL };
    run("prisma", ["migrate", "deploy"], dbEnv);
    run("tsx", ["prisma/seed.ts"], {
      ...dbEnv,
      SEED_ADMIN_EMAIL: env.SEED_ADMIN_EMAIL,
      SEED_ADMIN_PASSWORD: env.SEED_ADMIN_PASSWORD,
    });
    return;
  }
  const b2 = b2Settings(env.B2_ENDPOINT);
  const issues = [];
  if (!b2) issues.push("B2_ENDPOINT must be https://s3.<region>.backblazeb2.com without a bucket or path");
  for (const key of ["B2_BUCKET", "B2_KEY_ID", "B2_APPLICATION_KEY"]) {
    if (!env[key]?.trim() || env[key] !== env[key].trim())
      issues.push(key + " is missing or has surrounding whitespace");
  }
  if (!(env.SESSION_SECRET?.trim().length >= 32))
    issues.push("SESSION_SECRET must have at least 32 characters");
  const origin = siteOrigin(env.NEXT_PUBLIC_SITE_URL, env.VERCEL_PROJECT_PRODUCTION_URL);
  const site = URL.parse(origin);
  if ((origin || mode === "build") && (site?.protocol !== "https:" || site.pathname !== "/" || site.search || site.hash || site.username || site.password))
    issues.push("NEXT_PUBLIC_SITE_URL must be the HTTPS site origin");
  const source = mode === "build" ? "Vercel Environment Variables" : ".env.deploy.local";
  requireValue(!issues.length, ["Check " + source, ...issues].join("\n- "));
  const db = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
  try {
    const admin = await db.user.count({
      where: { role: "ADMIN", isActive: true },
    });
    const demo = await db.user.count({
      where: {
        email: {
          in: [
            "admin@rattanakal.archive",
            "curator@rattanakal.archive",
            "collector@rattanakal.archive",
          ],
        },
        isActive: true,
      },
    });
    requireValue(
      admin && !demo,
      "Create a real admin and disable old seed accounts before deployment",
    );
    console.log("Neon OK. Products:", await db.product.count());
  } finally {
    await db.$disconnect();
  }
  if (mode !== "check") return;
  const client = new S3Client({
    ...b2,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.B2_KEY_ID,
      secretAccessKey: env.B2_APPLICATION_KEY,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  const object = {
    Bucket: env.B2_BUCKET,
    Key: "temporary/check-" + randomUUID(),
  };
  const written = await client.send(
    new PutObjectCommand({ ...object, Body: "rattanakal" }),
  );
  try {
    const res = await client.send(new GetObjectCommand(object));
    requireValue(
      (await res.Body?.transformToString()) === "rattanakal",
      "B2 read error",
    );
  } finally {
    await client.send(
      new DeleteObjectCommand({ ...object, VersionId: written.VersionId }),
    );
  }
  console.log("B2 write/read/delete OK");
}
main().catch((error) => {
  console.error(
    error.constructor === Error && !error.code
      ? error.message
      : "Check failed: " + (error.code || error.name),
  );
  process.exitCode = 1;
});
