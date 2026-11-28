require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const subjects = [
  ['Marketing', 'Relationship marketing, CAC, CLV, retention and strategy'],
  ['Accounting', 'Financial and management accounting'],
  ['Finance', 'Corporate finance, valuation and investment'],
  ['Economics', 'Micro and macroeconomics'],
  ['Management', 'Operations, strategy and leadership']
];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

async function main() {
  await prisma.platformSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, mode: 'FREE' } });
  for (const [name, description] of subjects)
    await prisma.subject.upsert({ where: { name }, update: {}, create: { name, slug: slug(name), description } });

  const email = (process.env.ADMIN_EMAIL || 'admin@simulationsgh.com').toLowerCase();
  const admin = await prisma.user.upsert({
    where: { email }, update: {},
    create: {
      name: 'Platform Admin', email, role: 'ADMIN', creatorStatus: 'APPROVED',
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe123!', 12)
    }
  });

  // Relationship Marketing: migrated from TourentHub (9 modules, 17 cases, 73 verified answers).
  // Re-running the seed refreshes its content without touching student runs.
  const marketing = await prisma.subject.findUnique({ where: { name: 'Marketing' } });
  const rm = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'relationshipMarketing.json'), 'utf8'));
  const { title, description, ...content } = rm;
  const existing = await prisma.simulation.findFirst({ where: { title } });
  if (existing) {
    await prisma.simulation.update({ where: { id: existing.id }, data: { description, content } });
  } else {
    await prisma.simulation.create({
      data: { title, description, content, subjectId: marketing.id, creatorId: admin.id, status: 'PUBLISHED', isFree: true }
    });
  }
  // remove the old placeholder sample if present
  await prisma.simulation.deleteMany({ where: { title: 'Market Share Basics (Sample)' } });
  console.log('Seeded. Admin:', email, '| Relationship Marketing:', content.questions.length, 'questions');
}
main().finally(() => prisma.$disconnect());
