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
  if (mode === "init") {
    const direct = neonURL(env.DIRECT_URL, false);
    requireValue(
      direct.hostname === pooled.hostname.replace("-pooler.", ".") &&
        direct.pathname === pooled.pathname,
      "DIRECT_URL and DATABASE_URL must point to the same Neon database",
    );
    requireValue(
      env.SEED_ADMIN_PASSWORD?.length >= 16 &&
        env.SEED_ADMIN_EMAIL?.includes("@"),
      "Set the initial admin email and a password of at least 16 characters",
    );
    const dbEnv = { DATABASE_URL: env.DIRECT_URL };
    run("prisma", ["migrate", "deploy"], dbEnv);
    run("tsx", ["prisma/seed.ts"], {
      ...dbEnv,
      SEED_ADMIN_EMAIL: env.SEED_ADMIN_EMAIL,
      SEED_ADMIN_PASSWORD: env.SEED_ADMIN_PASSWORD,
    });
    return;
  }
  const region = env.B2_ENDPOINT?.match(
    /^https:\/\/s3\.([a-z0-9-]+)\.backblazeb2\.com\/?$/,
  )?.[1];
  requireValue(
    region && env.B2_BUCKET && env.B2_KEY_ID && env.B2_APPLICATION_KEY,
    "Missing or invalid B2 configuration",
  );
  requireValue(env.SESSION_SECRET?.length >= 32, "Set SESSION_SECRET");
  requireValue(
    URL.parse(env.NEXT_PUBLIC_SITE_URL || "")?.protocol === "https:",
    "Set NEXT_PUBLIC_SITE_URL to the HTTPS site origin",
  );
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
    endpoint: env.B2_ENDPOINT,
    region,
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
