import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const raw = process.env.DATABASE_URL ?? "";
  let connectionString = raw;
  let ssl: { rejectUnauthorized: boolean } | undefined;
  try {
    const u = new URL(raw);
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") {
      // Local tunnel to Neon: TLS is end-to-end but the certificate names
      // the Neon host, not localhost.
      const options = u.searchParams.get("options");
      u.search = "";
      if (options) u.searchParams.set("options", options);
      connectionString = u.toString();
      ssl = { rejectUnauthorized: false };
    }
  } catch {
    // Leave the connection string as provided.
  }
  const adapter = new PrismaPg({ connectionString, ...(ssl ? { ssl } : {}) });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
