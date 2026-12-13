import { PrismaClient, Role } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create owner user only
  const ownerEmail = process.env.OWNER_EMAIL || "owner@domain.com";
  const ownerPassword = process.env.OWNER_PASSWORD || "owner123";
  const ownerName = process.env.OWNER_NAME || "Agency Owner";

  const hashedPassword = await hash(ownerPassword, 12);

  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: {},
    create: {
      email: ownerEmail,
      name: ownerName,
      password: hashedPassword,
      role: Role.OWNER,
      employeeId: "OWNER001",
      department: "Management",
      position: "Owner",
      isActive: true,
      mustChangePassword: false,
    },
  });

  console.log("✅ Created owner:", owner.email);

  console.log("🎉 Seeding completed!");
  console.log("\n📋 Test Account:");
  console.log(`Owner: ${ownerEmail} / ${ownerPassword}`);
  console.log("\n⚠️  Change the default password after first login!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });