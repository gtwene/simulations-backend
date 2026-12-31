/* eslint-disable no-console */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CASE_INTRO = `The Sheffield Brew Co. Ltd: From Market Entry to Responsible Citizenship

Company Profile & Ghana Pilot Performance:
Sheffield Brew Company Ltd is a mid-tier British brewer headquartered in Sheffield, United Kingdom. Its UK portfolio comprises Sheffield Gold Lager (£12m illustrative annual UK sales), Steel City Ale (£7m), Northern Hops IPA (£9m), and Sheffield Reserve Stout (£4m), making an illustrative total of £32m. Following its first international expansion in Asia—where it gained experience in exporting, local partnerships, and product adaptation—Sheffield Brew entered Ghana’s competitive beverage market, which features strong incumbent brands, established trade distribution, urban hospitality demand, consumer price sensitivity, high digital engagement, and rising expectations for regulatory compliance and social responsibility.

Sheffield Brew has conditionally launched a small imported-product and distributor pilot through a Ghana operating subsidiary; local manufacturing is not yet approved. The company is now contemplating a contracted local packing operation. In the pilot period:
• Q1 → Q2 Product Units (standardised): 100,000 → 125,000 units (out of 5,000,000 → 5,500,000 total market volume).
• Q1 → Q2 Net Product Sales: GH₵1,500,000 → GH₵1,875,000 (out of GH₵65,000,000 → GH₵71,500,000 total market value).
• Q2 Trade Accounts: 200 opening active accounts, 40 new accounts acquired, and 210 closing active accounts (170 retained).

Divided Board & Stewardship Mandate:
The Board has approved a Governance and Responsibility Programme of GH₵600,000 and a separate Emergency Reserve of GH₵300,000. However, the Board is divided. Some directors argue that business exists primarily to generate lawful profit and economic value, while others contend that Sheffield Brew owes broader duties to consumers, employees, local communities, the environment, and society beyond minimum legal compliance. The Ghana team cannot purchase legitimacy through sponsorship or favourable publicity; it must earn credible acceptance through transparent governance, responsible conduct, fair relationships, and demonstrable outcomes.

Your Role & Non-Negotiable Governance Rules:
You have been appointed Ghana Corporate Affairs and Responsibility Committee Adviser working alongside management, the local Board, legal/compliance, quality, public affairs, finance, HR, employee representatives, and affected stakeholders to develop a comprehensive plan for managing community, government, and internal stakeholder relationships.

Because the simulation operates in a regulated alcoholic beverage market, you must NEVER propose targeting minors, vulnerable groups, or abstainers, making health, sexual performance, or social-status claims, unsafe consumption inducements, disguised promotion, bribery, secret political contributions, retaliation, deceptive consultation, data misuse, suppression of safety evidence, human-rights abuses, or environmental shortcuts. Safety, legal, and human-rights gates take precedence over game profits and scores—pausing, remediating, or exiting can be the optimal Board decision.

Baobab 3-Level Assessment Architecture (100 Marks):
• Level 1 — Anchor Frameworks (12%): Identify the overarching business–society framework (Carroll & Wood CSP) and integrate it at the Capstone Board review.
• Level 2 — Analytical Domains (28%): Navigate the five course units—(I) Business, Society & Stakeholders; (II) Corporate Governance & Public Affairs; (III) Business Ethics & Management; (IV) External Stakeholders; and (V) Internal Stakeholders.
• Level 3 — Diagnostic and Execution Tools (60%): Apply stakeholder salience, risk matrices, ethical filters, regulatory mapping, batch-recall reconciliation, environmental/community metrics, and workplace equity diagnostics.`;

const QUESTIONS = [
  {
    id: 'adv_q1',
    topicKey: 'unit1',
    title: 'Question 1: Corporate Citizenship & Stewardship Ledger (Unit I)',
    scenario:
      'Sheffield Brew’s Board has approved GH₵600,000 for its Ghana Governance and Responsibility Programme, while a director proposes donating GH₵120,000 to a high-profile community event to gain goodwill. However, three foundational controls are mandatory before any discretionary spend: Product quality & independent compliance verification (GH₵90,000), Privacy & data governance controls (GH₵65,000), and Worker health/safety improvement & training (GH₵85,000).',
    subQuestions: [
      {
        id: 'adv_q1a',
        label: 'a',
        type: 'CALCULATION',
        prompt:
          'Before management considers any preventive or discretionary initiatives, calculate the required baseline subtotal (GH₵) and the remaining discretionary balance (GH₵) available.',
        points: 20,
        decimalPlaces: 0,
        formulaHint: 'Required = 90,000 + 65,000 + 85,000; Discretionary = 600,000 − Required',
        officialWorking: 'Required = GH₵240,000; Discretionary = 600,000 − 240,000 = GH₵360,000',
        targets: [
          { id: 'adv_q1a_1', label: 'Required baseline subtotal', expectedValue: 240000, unit: 'GH₵', tolerance: 10 },
          { id: 'adv_q1a_2', label: 'Discretionary preventive balance', expectedValue: 360000, unit: 'GH₵', tolerance: 10 },
        ],
      },
      {
        id: 'adv_q1b',
        label: 'b',
        type: 'ESSAY',
        prompt:
          'Explain why philanthropic event sponsorship cannot compensate for unfulfilled foundational compliance or safety obligations at Sheffield Brew.',
        points: 15,
        rubricGuide:
          'Model rationale: Under Carroll’s four-part CSR model, economic, legal, and ethical duties are simultaneous foundational expectations; voluntary philanthropy cannot offset unresolved safety, privacy, or compliance harm.',
      },
    ],
  },
  {
    id: 'adv_q2',
    topicKey: 'unit4',
    title: 'Question 2: Product Safety Batch Reconciliation & Emergency Reserve (Unit IV)',
    scenario:
      'During the Ghana pilot, a quality alert identifies a potentially unsafe batch of 12,000 units: 3,200 units are quarantined in Sheffield Brew’s warehouse and 8,800 were shipped to trade accounts. At the monitoring checkpoint, 6,600 shipped units have been physically recovered and 1,100 are independently confirmed quarantined at trade accounts. Emergency response costs include GH₵140,000 mobilisation, GH₵6 × 8,800 shipped units handling provision, and GH₵35,000 consumer/trade support, funded from the separate GH₵300,000 Emergency Reserve.',
    subQuestions: [
      {
        id: 'adv_q2a',
        label: 'a',
        type: 'CALCULATION',
        prompt:
          'Calculate the percentage of the full 12,000-unit batch accounted for (including warehouse and trade quarantine) and the remaining unallocated emergency reserve (GH₵).',
        points: 30,
        decimalPlaces: 2,
        formulaHint: 'Accounted % = (3,200 + 6,600 + 1,100) ÷ 12,000 × 100; Reserve left = 300,000 − [140,000 + (6 × 8,800) + 35,000]',
        officialWorking: '10,900 ÷ 12,000 × 100 = 90.83%; Cost = GH₵227,800 → Remaining reserve = GH₵72,200',
        targets: [
          { id: 'adv_q2a_1', label: 'Full batch accounted for (%)', expectedValue: 90.83, unit: '%', tolerance: 0.1 },
          { id: 'adv_q2a_2', label: 'Remaining emergency reserve (GH₵)', expectedValue: 72200, unit: 'GH₵', tolerance: 10 },
        ],
      },
      {
        id: 'adv_q2b',
        label: 'b',
        type: 'ESSAY',
        prompt:
          'A commercial director proposes continuing sales until consumer injury is proven. Evaluate this proposal and justify the immediate safety-led action Sheffield Brew must take.',
        points: 15,
        rubricGuide:
          'Model rationale: Absence of confirmed injury is not proof of safety. Duty of care and precautionary reasoning require an immediate protective hold, tracing the 1,100 unaccounted units, and notifying the FDA/quality experts.',
      },
    ],
  },
];

const GRADED_TEST = {
  title: 'Business Advocacy: Business, Society and Government Relationships — Timed Assessment',
  totalMarks: 80,
  questions: QUESTIONS,
};

const DECISION_GAME = {
  gameType: 'sheffield_advocacy',
  tier: 'Expert',
  title: 'Sheffield Brew — Business Advocacy: Business, Society and Government Relationships',
  tagline: 'Carroll & Wood CSP · 5 Course Units · Hard Ethical/Safety Gates · Capstone Board Control',
  budgetCeiling: 600000,
  maxRounds: 21,
};

async function main() {
  let subject =
    (await prisma.subject.findFirst({ where: { slug: 'business-advocacy' } })) ||
    (await prisma.subject.findFirst({ where: { name: 'Business Advocacy & GBS' } }));

  const subjectData = {
    name: 'Business Advocacy: Business, Society and Government Relationships',
    slug: 'business-advocacy',
    description: 'Government, Business and Society relations, corporate citizenship, ethics, and public affairs.',
  };

  if (!subject) {
    subject = await prisma.subject.create({ data: subjectData });
  } else {
    subject = await prisma.subject.update({ where: { id: subject.id }, data: subjectData });
  }

  const creator =
    (await prisma.user.findFirst({ where: { role: 'ADMIN' } })) ||
    (await prisma.user.findFirst({ where: { role: 'CREATOR', creatorStatus: 'APPROVED' } })) ||
    (await prisma.user.findFirst());

  if (!creator) throw new Error('No user found in database to own the simulation.');

  const oldTitle = 'Business Advocacy & GBS: Sheffield Brew Corporate Citizenship in Ghana';
  const title = 'Business Advocacy: Business, Society and Government Relationships — Sheffield Brew in Ghana';
  const existing =
    (await prisma.simulation.findFirst({ where: { title } })) ||
    (await prisma.simulation.findFirst({ where: { title: oldTitle } }));

  const simData = {
    title,
    description:
      'Expert-tier Business Advocacy: Business, Society and Government Relationships simulation aligned to Carroll & Buchholtz (21 interconnected decision games across 5 course units + Capstone Board control).',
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
    console.log('Updated Business Advocacy simulation:', sim.id);
  } else {
    sim = await prisma.simulation.create({ data: simData });
    console.log('Created Business Advocacy simulation:', sim.id);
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
