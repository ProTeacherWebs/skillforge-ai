import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prismaInstance?: PrismaClient;
};

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  if (url.includes("placeholder") || url.includes("ep-xxx")) return false;
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function getPrisma(): PrismaClient {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "DATABASE_URL для Neon PostgreSQL не настроен. Проверьте файл .env."
    );
  }

  if (!globalForPrisma.prismaInstance) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });
    globalForPrisma.prismaInstance = new PrismaClient({ adapter });
  }

  return globalForPrisma.prismaInstance;
}
