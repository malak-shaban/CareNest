import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PLACEHOLDER_HASH = "seed-placeholder-hash";

async function createFamily(socialWorkerId, data) {
  const user = await prisma.user.upsert({
    where: { email: data.email },
    update: {},
    create: {
      name: data.name,
      email: data.email,
      passwordHash: PLACEHOLDER_HASH,
      role: "family",
      phone: data.phone,
    },
  });

  const family = await prisma.family.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      socialWorkerId,
      address: data.address,
      phone: data.phone,
    },
  });

  await prisma.child.upsert({
    where: { familyId: family.id },
    update: {},
    create: {
      familyId: family.id,
      name: data.childName,
      birthDate: new Date(data.birthDate),
      gender: data.gender,
    },
  });
}

async function main() {
  await prisma.user.upsert({
    where: { email: "admin@nestcare.test" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@nestcare.test",
      passwordHash: PLACEHOLDER_HASH,
      role: "admin",
    },
  });

  const worker = await prisma.user.upsert({
    where: { email: "worker@nestcare.test" },
    update: {},
    create: {
      name: "Social Worker One",
      email: "worker@nestcare.test",
      passwordHash: PLACEHOLDER_HASH,
      role: "social_worker",
      phone: "01000000001",
    },
  });

  await createFamily(worker.id, {
    name: "Family Under Six",
    email: "family1@nestcare.test",
    phone: "01000000002",
    address: "Cairo",
    childName: "Child Under Six",
    birthDate: "2022-03-15",
    gender: "female",
  });

  await createFamily(worker.id, {
    name: "Family Six Plus",
    email: "family2@nestcare.test",
    phone: "01000000003",
    address: "Giza",
    childName: "Child Six Plus",
    birthDate: "2014-09-10",
    gender: "male",
  });

  const twoMonthsAgo = new Date();
  twoMonthsAgo.setUTCMonth(twoMonthsAgo.getUTCMonth() - 2);

  await createFamily(worker.id, {
    name: "Family Baby",
    email: "family3@nestcare.test",
    phone: "01000000004",
    address: "Alexandria",
    childName: "Baby Two Months",
    birthDate: twoMonthsAgo.toISOString().slice(0, 10),
    gender: "female",
  });

  console.log("Seed done");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());