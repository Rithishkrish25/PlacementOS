import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Local CLI runs read .env.local (Next.js convention); on Vercel the
// variables are already in process.env. Values are never printed.
if (!process.env.DATABASE_URL_UNPOOLED && existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)="?([^"\n]*)"?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Direct (unpooled) connection for schema pushes / migrations.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
