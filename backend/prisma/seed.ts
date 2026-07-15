import { PrismaClient, Role } from '@prisma/client';
import { hashPassword } from '../src/utils/hash';

const prisma = new PrismaClient();

async function main() {
  const password = await hashPassword('SuperAdmin123!');

  await prisma.user.upsert({
    where: { email: 'admin@hostel.local' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@hostel.local',
      password,
      role: Role.SUPER_ADMIN
    }
  });

  console.log('Seed completed.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
