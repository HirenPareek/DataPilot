import bcrypt from 'bcrypt';
import { prisma } from './prisma.js';

const SALT_ROUNDS = 12;

async function seed() {
  const email = 'admin@datapilot.app';
  const name = 'Admin';
  const password = 'Password123';
  const orgName = 'DataPilot Test Org';

  try {
    // Check if user already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`Admin account with email ${email} already exists.`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const result = await prisma.$transaction(async (tx) => {
      // Create a test organization
      const org = await tx.organization.create({
        data: {
          name: orgName,
          plan: 'PRO', // Grant PRO privileges for testing all features
          onboardingComplete: false, // Will prompt onboarding wizard on first login
        },
      });

      // Create the Admin user
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: 'ADMIN',
          orgId: org.id,
          isVerified: true, // Mark verified directly
        },
      });

      return { user, org };
    });

    console.log('\n=========================================');
    console.log('Admin account created successfully!');
    console.log('Email:    ', email);
    console.log('Password: ', password);
    console.log('Org Name: ', orgName);
    console.log('Plan:     ', result.org.plan);
    console.log('=========================================\n');
  } catch (error) {
    console.error('Error seeding admin account:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
