import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL ?? "postgresql://missing:missing@127.0.0.1:1/missing";
const adapter = new PrismaPg({ connectionString });
const prismaGlobal = globalThis as typeof globalThis & { orbitPrisma?: PrismaClient };

export const prisma = prismaGlobal.orbitPrisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") prismaGlobal.orbitPrisma = prisma;

export async function checkDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
