/* eslint-disable no-console */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CASE_INTRO = `Company Profile & Pilot Context:
Sheffield Brew Company Ltd is a mid-tier British brewer headquartered in Sheffield with four UK brands (Sheffield Gold Lager £12m, Steel City Ale £7m, Northern Hops IPA £9m, Sheffield Reserve Stout £4m; £32m total) and prior Asian market-entry experience. Following its conditional Ghana import and distributor pilot (Q1: 100,000 units / GH₵1.50m → Q2: 125,000 units / GH₵1.875m; 200 opening to 210 closing trade accounts), the company is now evaluating a contracted local packing operation.

Your Role & Governance Mandate:
You are the Ghana Corporate Affairs and Responsibility Committee adviser working with management, the local Board, legal/compliance, quality, public affairs, finance, HR, employee representatives, and affected stakeholders. The Board has approved a GH₵600,000 Governance & Responsibility Programme and a separate GH₵300,000 Emergency Reserve.

Hard Safety, Legal & Rights Rules:
Never propose targeting minors, vulnerable groups, or abstainers, making health/status claims, bribery, secret political contributions, retaliation, deceptive consultation, data misuse, or suppressing safety evidence. Safety, legal, and human-rights gates override game profits and scores — pausing, remediating, or exiting can be the optimal Board decision.

Assessment Architecture (100 Marks):
Level 1 — Anchor Frameworks (12%): Carroll & Wood Corporate Social Performance (CSP) model.
Level 2 — Analytical Domains (28%): Five course units (Business & Society; Governance & Public Affairs; Business Ethics; External Stakeholders; Internal Stakeholders).
Level 3 — Diagnostic and Execution Tools (60%): 21 interconnected decision games culminating in the Capstone Board Decision.`;

const QUESTIONS = [
  {
    id: 'adv_q1',
    topicKey: 'unit1',
    title: 'Question 1: Corporate Citizenship & Stewardship Budget (Unit I)',
    scenario:
      'The Board has approved GH₵600,000 for the Ghana Governance & Responsibility Programme. Three foundational controls are mandatory: Product quality & independent compliance verification (GH₵90,000), Privacy & data governance controls (GH₵65,000), and Worker health/safety improvement & training (GH₵85,000).',
    subQuestions: [
      {
        id: 'adv_q1a',
        label: 'a',
        type: 'CALCULATION',
        prompt: 'Calculate the required baseline subtotal (GH₵) and the remaining discretionary balance (GH₵) available for preventive stakeholder programmes.',
        points: 20,
        decimalPlaces: 0,
        formulaHint: 'Required = 90,000 + 65,000 + 85,000; Discretionary = 600,000 − Required',
        officialWorking: 'Required = GH₵240,000; Discretionary = 600,000 − 240,000 = GH₵360,000',
        targets: [
          { id: 'adv_q1a_1', label: 'Required baseline subtotal', expectedValue: 240000, unit: 'GH₵', tolerance: 10 },
          { id: 'adv_q1a_2', label: 'Discretionary preventive balance', expectedValue: 360000, unit: 'GH₵', tolerance: 10 },
        ],
      },
    ],
  },
  {
    id: 'adv_q2',
    topicKey: 'unit4',
    title: 'Question 2: Product Safety Batch Reconciliation & Emergency Reserve (Unit IV)',
    scenario:
      'A quality alert flags a potentially unsafe batch of 12,000 units: 3,200 are quarantined in the warehouse and 8,800 were shipped. At checkpoint, 6,600 shipped units are physically recovered and 1,100 are confirmed quarantined at trade accounts. Emergency costs: GH₵140,000 mobilisation + GH₵6 × 8,800 shipped units + GH₵35,000 support, funded from a separate GH₵300,000 emergency reserve.',
    subQuestions: [
      {
        id: 'adv_q2a',
        label: 'a',
        type: 'CALCULATION',
        prompt: 'Calculate the percentage of the full 12,000-unit batch accounted for (including warehouse & trade quarantine) and the remaining unallocated emergency reserve (GH₵).',
        points: 30,
        decimalPlaces: 2,
        formulaHint: 'Accounted % = (3,200 + 6,600 + 1,100) ÷ 12,000 × 100; Reserve left = 300,000 − [140,000 + (6 × 8,800) + 35,000]',
        officialWorking: '10,900 ÷ 12,000 × 100 = 90.83%; Cost = GH₵227,800 → Remaining reserve = GH₵72,200',
        targets: [
          { id: 'adv_q2a_1', label: 'Full batch accounted for (%)', expectedValue: 90.83, unit: '%', tolerance: 0.1 },
          { id: 'adv_q2a_2', label: 'Remaining emergency reserve (GH₵)', expectedValue: 72200, unit: 'GH₵', tolerance: 10 },
        ],
      },
    ],
  },
];

const GRADED_TEST = {
  title: 'Business Advocacy & GBS Relations — Timed Assessment',
  totalMarks: 50,
  questions: QUESTIONS,
};

const DECISION_GAME = {
  gameType: 'sheffield_advocacy',
  tier: 'Expert',
  title: 'Sheffield Brew — Business Advocacy & GBS Relations (21-Game Suite)',
  tagline: 'Carroll & Wood CSP · 5 Course Units · Hard Ethical/Safety Gates · Capstone Board Control',
  budgetCeiling: 600000,
  maxRounds: 21,
};

async function main() {
  let subject = await prisma.subject.findFirst({ where: { slug: 'business-advocacy' } });
  if (!subject) {
    subject = await prisma.subject.create({
      data: {
        name: 'Business Advocacy & GBS',
        slug: 'business-advocacy',
        description: 'Government, Business and Society relations, corporate citizenship, ethics, and public affairs.',
      },
    });
  }

  const creator =
    (await prisma.user.findFirst({ where: { role: 'ADMIN' } })) ||
    (await prisma.user.findFirst({ where: { role: 'CREATOR', creatorStatus: 'APPROVED' } })) ||
    (await prisma.user.findFirst());

  if (!creator) throw new Error('No user found in database to own the simulation.');

  const title = 'Business Advocacy & GBS: Sheffield Brew Corporate Citizenship in Ghana';
  const existing = await prisma.simulation.findFirst({ where: { title } });

  const simData = {
    title,
    description:
      'Expert-tier Government, Business and Society Relations simulation aligned to Carroll & Buchholtz (21 interconnected decision games across 5 course units + Capstone Board control).',
    subjectId: subject.id,
    creatorId: creator.id,
    status: 'PUBLISHED',
    isFree: false,
    testDurationMins: 120,
    content: {
      tier: 'Expert',
      intro: CASE_INTRO,
      questions: QUESTIONS,
      gradedTest: GRADED_TEST,
      decisionGame: DECISION_GAME,
    },
  };

  let sim;
  if (existing) {
    sim = await prisma.simulation.update({ where: { id: existing.id }, data: simData });
    console.log('Updated existing Business Advocacy simulation:', sim.id);
  } else {
    sim = await prisma.simulation.create({ data: simData });
    console.log('Created new Business Advocacy simulation:', sim.id);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
