const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const tables = await prisma.$queryRawUnsafe(
    "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"
  );
  console.log("✓ Connected to PostgreSQL");
  console.log(
    `✓ Tables found: ${tables.length - 1} (excluding _prisma_migrations)`
  );
  tables.forEach((t) => console.log(`  - ${t.tablename}`));
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error("✗ Connection failed:", e.message);
  process.exit(1);
});
