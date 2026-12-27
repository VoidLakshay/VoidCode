import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

// Creates the admin account from ADMIN_EMAIL and ADMIN_PASSWORD in .env, or updates it when it
// exists. Run it again after changing them: npm run db:admin
const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email && !password) {
    console.log("No ADMIN_EMAIL in .env: no admin account created.");
    return;
  }

  if (!email?.includes("@") || !password || password.length < 8) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) in .env");
  }

  const admin = {
    password: await bcrypt.hash(password, 10),
    role: "ADMIN",
    isVerified: true,
    refreshToken: null, // Log out sessions made with the old password.
  };

  await prisma.user.upsert({
    where: { email },
    create: { ...admin, email, name: "Admin", userName: "admin" },
    update: admin,
  });

  console.log(`Admin account ready: ${email}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
