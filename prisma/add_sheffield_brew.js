require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const CASE_INTRO = `Company Profile & Core Brands:
Sheffield Brew Co. Ltd is a mid-tier British brewery established in the early 2000s and headquartered in Sheffield, United Kingdom. Its portfolio comprises four core brands: Sheffield Gold Lager, Steel City Ale, Northern Hops IPA, and Sheffield Reserve Stout.

Asian Market Entry Experience (2020):
Following its 2020 international expansion into Asia, Sheffield Brew achieved 10–15% export revenue growth by partnering with local distributors, introducing limited-edition flavour adaptations, investing in digital marketing, and applying premium penetration pricing. Building on this experience, the brewery is now evaluating entry into Ghana's beer market.

Ghana Macro & Digital Landscape (2025/2026):
Ghana has a population of ~35 million with a median age of 21 and 9–10 million consumers aged 18–34. Consumption is split 60% urban and 40% rural, concentrated in Accra, Kumasi, Sekondi-Takoradi, and Cape Coast (including the "December in GH" festival hub). Digital reach is strong, with 26.3 million internet users (74.6%) and 8.6 million social media users, while inflation eased from a 23.8% peak in 2024 to ~3% in Q1 2026.

Beer Industry & Regulatory Environment:
Roughly 70% of adults consume alcohol. The formal beer and stout market is led by Guinness Ghana Breweries (50%+ share) and Accra Brewery Limited (30–40% share), alongside indigenous bitters leader Kasapreko (40–50% bitters share) and traditional substitutes such as palm wine and akpeteshie. Key regulators overseeing licensing, standards, excise taxes, and advertising are the FDA, GSA, and GRA.

Assessment Guidance (120 mins · 100 Marks):
Progress chronologically using the Baobab Simulation Model — Level 1 Anchor Framework (SOSTAC), Level 2 Analytical Domains (PESTEL, Porter's Five Forces, SWOT, STP), and Level 3 Diagnostic Tools (SOSTAC Implementation & Control).`;

const { QUESTIONS } = require('./sheffieldQuestions');

const GRADED_TEST = {
  title: 'Sheffield Brew Ghana Market Entry — Quantitative & Case Metrics Test',
  questions: [
    {
      id: 'sb_t1',
      title: 'Ghana Market & Digital Reach Figures',
      scenario: 'Use the 2025/2026 Ghana Market Overview data from the Sheffield Brew Case Study.',
      subQuestions: [
        {
          id: 'sb_t1a',
          label: 'a',
          type: 'CALCULATION',
          prompt: 'If Ghana’s total population is 35,000,000 and 74.6% are internet users (26.3M), calculate the percentage of internet users who are social media users (8.6M ÷ 26.3M × 100).',
          points: 25,
          decimalPlaces: 2,
          formulaHint: '(Social Media Users ÷ Internet Users) × 100',
          officialWorking: '(8,600,000 ÷ 26,300,000) × 100 = 32.70%',
          targets: [{ id: 'sb_t1a_1', label: 'Social media share of internet users', expectedValue: 32.7, unit: '%', tolerance: 0.5 }],
        },
        {
          id: 'sb_t1b',
          label: 'b',
          type: 'CALCULATION',
          prompt: 'Given 70% of Ghana’s 35,000,000 population is the adult/alcohol-consuming benchmark cited in the case and 60% of consumption is urban, calculate the implied urban population share (60% of 35,000,000).',
          points: 25,
          decimalPlaces: 0,
          formulaHint: '35,000,000 × 0.60',
          officialWorking: '35,000,000 × 0.60 = 21,000,000',
          targets: [{ id: 'sb_t1b_1', label: 'Urban population equivalent', expectedValue: 21000000, unit: 'people', tolerance: 1000 }],
        },
      ],
    },
    {
      id: 'sb_t2',
      title: 'Macroeconomic & Competitive Benchmark',
      scenario: 'Evaluate Ghana’s inflation easing and Sheffield Brew’s 5-year SMART market share target.',
      subQuestions: [
        {
          id: 'sb_t2a',
          label: 'a',
          type: 'CALCULATION',
          prompt: 'Calculate the percentage-point drop in Ghana’s inflation from the 2024 peak (23.8%) to Q1 2026 (3.0%).',
          points: 25,
          decimalPlaces: 1,
          formulaHint: '2024 Peak Inflation − Q1 2026 Inflation',
          officialWorking: '23.8% − 3.0% = 20.8 percentage points',
          targets: [{ id: 'sb_t2a_1', label: 'Inflation reduction (percentage points)', expectedValue: 20.8, unit: '%', tolerance: 0.2 }],
        },
        {
          id: 'sb_t2b',
          label: 'b',
          type: 'CALCULATION',
          prompt: 'Using the midpoint of Sheffield Brew’s 5-year SMART market share objective (3% to 5%), what is the target market share (%)?',
          points: 25,
          decimalPlaces: 1,
          formulaHint: '(3 + 5) ÷ 2',
          officialWorking: '(3 + 5) ÷ 2 = 4.0%',
          targets: [{ id: 'sb_t2b_1', label: 'Midpoint SMART market share target', expectedValue: 4.0, unit: '%', tolerance: 0.1 }],
        },
      ],
    },
  ],
};

const DECISION_GAME = {
  gameType: 'sheffield_baobab',
  tier: 'Expert',
  title: 'Sheffield Brew Ghana — Baobab 9-Stage Decision Game',
  tagline: 'Progressive Level 1–3 Strategic Marketing Entry Simulation (SOSTAC → Currency Shock → Analytics)',
  budgetCeiling: 5000000,
  maxRounds: 9,
  departments: [
    { key: 'sb_regulatory_intel', title: 'Regulatory & Market Intelligence (PESTEL / FDA / GSA)', subtitle: 'Secures FDA/GSA/GRA compliance and macro risk mitigation.', effect: 'care' },
    { key: 'sb_distributor_partners', title: 'Local Distributor & Joint Venture Partnerships', subtitle: 'Builds urban channel reach across Accra, Kumasi & Takoradi.', effect: 'partnerships' },
    { key: 'sb_product_adaptation', title: 'Portfolio & Local Flavour Adaptation (Gold Lager / IPA)', subtitle: 'Adapts Sheffield Brew brands and local sorghum sourcing.', effect: 'product' },
    { key: 'sb_premium_pricing', title: 'Premium Penetration Pricing & Trade Margins', subtitle: 'Balances accessibility against incumbent Club & Guinness pricing.', effect: 'acquisition' },
    { key: 'sb_digital_social', title: 'Digital, Social Media & Influencer Engagement', subtitle: 'Targets Ghana’s 8.6M social media users aged 18–34.', effect: 'social' },
    { key: 'sb_nightlife_events', title: 'Nightlife, Music & "December in GH" Sponsorships', subtitle: 'Drives experiential trial among urban professionals & diaspora.', effect: 'brand' },
    { key: 'sb_loyalty_crm', title: 'Trade & Consumer Loyalty Retention Programmes', subtitle: 'Protects repeat purchase against bitters and local rivals.', effect: 'retention' },
    { key: 'sb_control_audits', title: 'Retail Audits, Consumer Surveys & Digital Analytics', subtitle: 'Monitors KPIs, outlet availability, and ROI feedback.', effect: 'analytics' },
  ],
  initiatives: [
    { id: 'sb_init_contract_brew', name: 'Local Contract Brewing & Sorghum Sourcing', cost: 30000, description: 'Reduces import excise burden and improves local content compliance.', impact: 'Lower unit cost & faster supply' },
    { id: 'sb_init_december_gh', name: '"December in GH" Diaspora Festival Activation', cost: 25000, description: 'Headline craft-beer experiential bars across Accra and Cape Coast.', impact: 'High urban & diaspora brand awareness' },
    { id: 'sb_init_on_trade', name: 'VIP Hotel, Lounge & Restaurant Exclusives', cost: 22000, description: 'Secures premium tap/bottle placement in top hospitality venues.', impact: 'Higher margin & repeat trial' },
    { id: 'sb_init_audit_panel', name: 'Continuous Retail Audit & Social Listening Suite', cost: 15000, description: 'Tracks stock-outs, share, and campaign attribution weekly.', impact: 'Sharper strategic control' },
  ],
  quarters: [
    {
      round: 1,
      title: 'Section 1: Situation Analysis, PESTEL & Five Forces Readiness',
      objective: 'Complete regulatory clearance (FDA/GSA/GRA), market research, and distributor due diligence before launch.',
      challenge: 'Guinness Ghana (50%+) and Accra Brewery (30–40%) control key distribution networks while herbal bitters (Kasapreko) compete aggressively.',
      externalEvent: 'FDA & GRA mandate health-warning packaging and updated excise registration prior to commercial import.',
    },
    {
      round: 2,
      title: 'Section 2: SMART Objectives, STP & Market Entry Strategy',
      objective: 'Lock in urban distribution partners in Accra, Kumasi & Sekondi-Takoradi targeting the 21–35 urban professional segment.',
      challenge: 'Zero baseline brand awareness in Ghana requires credible local partnerships and clear differentiation.',
      externalEvent: 'Accra Brewery launches a promotional price discount on Club Beer across major urban pubs.',
    },
    {
      round: 3,
      title: 'Section 3: Marketing Mix (4Ps) & "December in GH" Execution',
      objective: 'Deploy premium penetration pricing, on-trade hospitality placements, digital influencers, and festival sponsorships.',
      challenge: 'Balancing premium British craft equity with Ghanaian buyer price sensitivity.',
      externalEvent: 'Peak "December in GH" tourism & diaspora arrivals surge nightlife demand by 25% across Accra and Cape Coast.',
    },
    {
      round: 4,
      title: 'Section 4: Strategic Control, Retail Audits & Long-Term Share',
      objective: 'Institutionalise retail audits, consumer surveys, and digital analytics to defend repeat purchase and hit 3–5% share trajectory.',
      challenge: 'Sustaining post-festival retention and guarding against substitute drinks (akpeteshie, palm wine, bitters).',
      externalEvent: 'Q1 macroeconomic stability (3% inflation) boosts middle-class discretionary hospitality spending.',
    },
  ],
};

async function main() {
  let marketing = await prisma.subject.findFirst({ where: { slug: 'marketing' } });
  if (!marketing) {
    marketing = await prisma.subject.create({
      data: { name: 'Marketing', slug: 'marketing', description: 'Strategic marketing, consumer behaviour & market entry simulations.' },
    });
  }

  const creator =
    (await prisma.user.findFirst({ where: { role: 'ADMIN' } })) ||
    (await prisma.user.findFirst({ where: { role: 'CREATOR', creatorStatus: 'APPROVED' } })) ||
    (await prisma.user.findFirst());

  if (!creator) throw new Error('No user found in database to own the simulation.');

  const title = 'International Market Entry: Sheffield Brew Entry into Ghana';
  const existing = await prisma.simulation.findFirst({ where: { title } });

  const simData = {
    title,
    description:
      'Expert-tier MBA Strategic Marketing Plan simulation analysing Sheffield Brew Co. Ltd’s entry into Ghana using SOSTAC, PESTEL, Porter’s Five Forces, SWOT, STP, 4Ps, and Strategic Control.',
    subjectId: marketing.id,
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
    console.log('Updated existing Sheffield Brew simulation:', sim.id);
  } else {
    sim = await prisma.simulation.create({ data: simData });
    console.log('Created Sheffield Brew simulation:', sim.id);
  }

  const srcDoc = '/Users/z/Downloads/Sheffield Brew Case Study.docx';
  if (fs.existsSync(srcDoc)) {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    const existingDoc = await prisma.simulationDocument.findFirst({
      where: { simulationId: sim.id, filename: 'Sheffield Brew Case Study.docx' },
    });
    if (!existingDoc) {
      const storedName = `${crypto.randomUUID()}.docx`;
      fs.copyFileSync(srcDoc, path.join(uploadDir, storedName));
      const stat = fs.statSync(srcDoc);
      await prisma.simulationDocument.create({
        data: {
          simulationId: sim.id,
          filename: 'Sheffield Brew Case Study.docx',
          storedName,
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          size: stat.size,
        },
      });
      console.log('Attached Sheffield Brew Case Study.docx');
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
