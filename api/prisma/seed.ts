import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const users = [
    {
      email: 'admin@safechild.com',
      name: 'Daycare Admin',
      password: 'Admin123!',
      role: 'ADMIN' as const,
    },
    {
      email: 'staff@safechild.com',
      name: 'Front Desk Staff',
      password: 'Staff123!',
      role: 'STAFF' as const,
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        password: await bcrypt.hash(u.password, 10),
        role: u.role,
      },
    });
  }

  console.log('Seeded admin and staff accounts');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });