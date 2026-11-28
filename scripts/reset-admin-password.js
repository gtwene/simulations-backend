// Sets a new strong random admin password: updates the DB and backend/.env
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const pw = crypto.randomBytes(12).toString('base64').replace(/[^A-Za-z0-9]/g, '').slice(0, 14) + 'aA1!';

(async () => {
  const email = (process.env.ADMIN_EMAIL || 'admin@simulationsgh.com').toLowerCase();
  await prisma.user.update({ where: { email }, data: { passwordHash: await bcrypt.hash(pw, 12) } });
  const envPath = path.join(__dirname, '..', '.env');
  let env = fs.readFileSync(envPath, 'utf8');
  env = env.replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD="${pw}"`);
  fs.writeFileSync(envPath, env);
  console.log('ADMIN_EMAIL=' + email);
  console.log('ADMIN_PASSWORD=' + pw);
  await prisma.$disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
