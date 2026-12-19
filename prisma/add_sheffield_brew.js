require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const CASE_INTRO = `Sheffield Brew Co. Ltd is a mid-tier British brewery established in the early 2000s and headquartered in Sheffield, United Kingdom, with four core brands: Sheffield Gold Lager, Steel City Ale, Northern Hops IPA, and Sheffield Reserve Stout. Following its 2020 international expansion into Asia (achieving 10–15% export revenue growth via local distributor partnerships, limited-edition flavour adaptation, digital marketing, and premium penetration pricing), Sheffield Brew is evaluating entry into Ghana's beer market.

Ghana (2025/2026) has a population of ~35 million (median age 21; 9–10 million aged 18–34), 60% urban / 40% rural consumption concentrated in Accra, Kumasi, Sekondi-Takoradi, and Cape Coast ("December in GH" festival hub), 26.3 million internet users (74.6%), and 8.6 million social media users. Inflation eased from a 23.8% peak in 2024 to ~3% in Q1 2026. About 70% of adults consume alcohol, led by Guinness Ghana Breweries (50%+ share) and Accra Brewery Limited (30–40% share), alongside indigenous bitters leader Kasapreko (40–50% bitters share) and substitutes such as palm wine and akpeteshie. Key regulators are FDA, GSA, and GRA.

Assessment Guidance (120 mins · 100 Marks): Progress chronologically using the Baobab Simulation Model — Level 1 Anchor Framework (SOSTAC), Level 2 Analytical Domains (PESTEL, Porter's Five Forces, SWOT, STP), and Level 3 Diagnostic Tools (SOSTAC Implementation & Control).`;

const QUESTIONS = [
  {
    id: 'sb_q1',
    title: 'Question 1: Strategic Framework Identification (10 Marks)',
    scenario:
      'Sheffield Brew has no prior footprint or distribution network in Ghana and must transition from situational market intelligence to tactical execution and post-entry control.',
    tableData: {
      headers: ['Baobab Cognitive Level', 'Stage Focus', 'Key Theories'],
      rows: [
        ['Level 1', 'Anchor Framework (Strategic Selection)', 'SOSTAC (Paul R. Smith), Market Orientation, Porter Competitive Strategy'],
        ['Level 2', 'Analytical Domain (Decomposition)', 'PESTEL, Porter Five Forces, SWOT, STP'],
        ['Level 3', 'Diagnostic Tools (Decision & Control)', 'SMART Objectives, 4Ps, IMC, Retail Audits, Surveys, Digital Analytics'],
      ],
    },
    subQuestions: [
      {
        id: 'sb_q1a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Identify the most appropriate strategic marketing planning framework to guide Sheffield Brew’s Ghana entry. (2 marks)',
        points: 2,
        rubricGuide: 'Model Answer: The SOSTAC Marketing Planning Framework developed by Paul R. Smith (Situation Analysis, Objectives, Strategy, Tactics, Action, and Control).',
        targets: [],
      },
      {
        id: 'sb_q1b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Explain its relevance to international market entry decisions. (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Structures international entry logically from environmental diagnosis (Ghana macro/industry analysis) to clear SMART targets, entry mode selection, 4Ps adaptation, and control; integrates Market Orientation Theory and Customer Value Proposition Theory.',
        targets: [],
      },
      {
        id: 'sb_q1c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Discuss how the framework structures the strategic marketing planning process. (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Sequential 6-stage architecture: (1) Situation Analysis (where are we now?), (2) Objectives (where do we want to be?), (3) Strategy (how do we get there?), (4) Tactics (4Ps/details), (5) Action (implementation/partnerships), (6) Control (monitoring KPIs).',
        targets: [],
      },
    ],
  },
  {
    id: 'sb_q2',
    title: 'Question 2: Macro-Environmental Analysis — PESTEL (15 Marks)',
    scenario:
      'Analyse the macro-environmental forces shaping the Ghanaian beer and alcoholic beverage market as of 2025/2026.',
    tableData: {
      headers: ['Ghana Macro Indicator (2025/2026)', 'Figure / Status'],
      rows: [
        ['Total Population / Median Age', '~35 million / ~21 years'],
        ['Core 18–34 Alcohol Demographic', '9–10 million'],
        ['Urban / Rural Consumption Split', '60% Urban / 40% Rural'],
        ['Internet Users / Social Media Users', '26.3 million (74.6%) / 8.6 million'],
        ['Inflation (2024 Peak → Q1 2026)', '23.8% → ~3%'],
        ['Key Regulators', 'FDA, GSA, GRA (excise tax, ad rules, health warnings)'],
      ],
    },
    subQuestions: [
      {
        id: 'sb_q2a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Analyse the political and regulatory environment affecting breweries. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Stable democracy encouraging FDI, moderated by structured compliance with FDA (licensing/safety), GSA (standards), and GRA (excise taxes), plus local content policies and alcohol advertising/health warning rules.',
        targets: [],
      },
      {
        id: 'sb_q2b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Evaluate the economic conditions influencing beer consumption. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Macroeconomic stabilisation (inflation easing from 23.8% in 2024 to ~3% in Q1 2026; currency outlook stabilising), expanding middle class, and growing nightlife/tourism demand, tempered by consumer price sensitivity.',
        targets: [],
      },
      {
        id: 'sb_q2c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Examine relevant socio-cultural trends affecting alcohol consumption. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: 70% adult alcohol consumption; youth-heavy 18–34 demographic (9–10M); strong festival, football, and music culture; seasonal "December in GH" diaspora spikes across Accra, Kumasi, Sekondi-Takoradi, and Cape Coast.',
        targets: [],
      },
      {
        id: 'sb_q2d',
        label: 'd',
        type: 'ESSAY',
        prompt: 'Discuss the role of technology and digital media in shaping marketing opportunities. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: 26.3M internet users (74.6%) and 8.6M social media users create high-leverage digital, influencer, and community engagement opportunities for urban youth and diaspora audiences.',
        targets: [],
      },
      {
        id: 'sb_q2e',
        label: 'e',
        type: 'ESSAY',
        prompt: 'Explain the strategic implications of these macro-environmental factors for Sheffield Brew. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Early regulatory licensing with FDA/GSA/GRA, local distributor partnerships, digital-first urban marketing, and seasonal festival activation while pricing sensitively for local purchasing power.',
        targets: [],
      },
    ],
  },
  {
    id: 'sb_q3',
    title: 'Question 3: Industry Structure Analysis — Porter’s Five Forces (15 Marks)',
    scenario:
      'Evaluate the competitive structure of the Ghanaian beer industry using Michael E. Porter’s Five Forces framework.',
    tableData: {
      headers: ['Industry Player / Category', 'Key Brands', 'Estimated Share'],
      rows: [
        ['Guinness Ghana Breweries (Castel / ex-Diageo)', 'Guinness Foreign Extra Stout, Malta Guinness, Smirnoff Ice, Orijin', '50%+ (Beer/Stout)'],
        ['Accra Brewery Limited (ex-AB InBev)', 'Club Beer, Eagle Lager, Budweiser Ghana', '30–40% (Beer)'],
        ['Kasapreko Company Limited', 'Alomo Bitters, K20', '40–50% (Bitters)'],
      ],
    },
    subQuestions: [
      {
        id: 'sb_q3a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Evaluate the Threat of New Entrants. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Moderate — attractive market and FDI openness, but incumbent distribution control, strong brand loyalty, licensing, and local content rules create meaningful entry barriers.',
        targets: [],
      },
      {
        id: 'sb_q3b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Evaluate the Bargaining Power of Suppliers. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Low to Moderate — inputs (barley, sorghum, bottles, cans) can be diversified between imports and locally sourced agricultural sorghum.',
        targets: [],
      },
      {
        id: 'sb_q3c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Evaluate the Bargaining Power of Buyers. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Moderate — consumers are price-sensitive due to income constraints, yet strong cultural brand loyalty moderates switching.',
        targets: [],
      },
      {
        id: 'sb_q3d',
        label: 'd',
        type: 'ESSAY',
        prompt: 'Evaluate the Threat of Substitute Products. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: High — strong alternatives including palm wine, akpeteshie (local gin), herbal/aphrodisiac bitters (Kasapreko), and energy drinks.',
        targets: [],
      },
      {
        id: 'sb_q3e',
        label: 'e',
        type: 'ESSAY',
        prompt: 'Evaluate the Intensity of Competitive Rivalry. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: High — concentrated duopoly leadership by Guinness Ghana (50%+) and Accra Brewery (30–40%) with deep distribution and sponsorship budgets.',
        targets: [],
      },
    ],
  },
  {
    id: 'sb_q4',
    title: 'Question 4: Internal Strategic Assessment — SWOT (10 Marks)',
    scenario:
      'Synthesise Sheffield Brew’s internal capabilities and external Ghanaian market realities into a SWOT analysis.',
    subQuestions: [
      {
        id: 'sb_q4a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Identify Sheffield Brew’s Internal Strengths. (2 marks)',
        points: 2,
        rubricGuide: 'Model Answer: British brewing heritage, four differentiated core brands (Gold Lager, Steel City Ale, Northern Hops IPA, Reserve Stout), unique brewing techniques, and prior Asian internationalisation experience.',
        targets: [],
      },
      {
        id: 'sb_q4b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Identify Sheffield Brew’s Internal Weaknesses. (2 marks)',
        points: 2,
        rubricGuide: 'Model Answer: Low/zero brand awareness in Ghana, lack of local distribution networks, absence of local partnerships, and mid-tier scale compared to global giants.',
        targets: [],
      },
      {
        id: 'sb_q4c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Identify External Opportunities in Ghana. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Youthful population (median age 21), expanding urban nightlife economy, growing premium beer segment, and "December in GH" tourism/diaspora demand.',
        targets: [],
      },
      {
        id: 'sb_q4d',
        label: 'd',
        type: 'ESSAY',
        prompt: 'Identify External Threats in Ghana. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Dominant incumbents (Guinness Ghana, Accra Brewery), excise/regulatory policy shifts, and high substitute pressure from bitters and local spirits.',
        targets: [],
      },
    ],
  },
  {
    id: 'sb_q5',
    title: 'Question 5: Market Segmentation, Targeting & Positioning — STP (15 Marks)',
    scenario:
      'Apply the STP framework to define how Sheffield Brew should segment, target, and position its brand in Ghana.',
    subQuestions: [
      {
        id: 'sb_q5a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Identify relevant segmentation variables. (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Demographic (18–34 urban youth/professionals), Geographic (Accra, Kumasi, Sekondi-Takoradi, Cape Coast), Psychographic (nightlife enthusiasts, aspirational consumers), Behavioural (premium/craft brand seekers).',
        targets: [],
      },
      {
        id: 'sb_q5b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Recommend a target market segment. (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Young urban professionals, aspirational nightlife consumers, and returning diaspora aged 21–35 in Accra, Kumasi, and Sekondi-Takoradi.',
        targets: [],
      },
      {
        id: 'sb_q5c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Develop a clear positioning strategy for Sheffield Brew. (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Position as an authentic, premium international British craft-style beer offering distinctive flavour and social prestige at an accessible premium price.',
        targets: [],
      },
      {
        id: 'sb_q5d',
        label: 'd',
        type: 'ESSAY',
        prompt: 'Support the positioning strategy using relevant marketing theory such as Al Ries and Jack Trout. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Apply Ries & Trout Positioning Theory (owning a distinct mental space — "British craft heritage" rather than competing head-on with Club Beer/Guinness), Consumer Culture Theory, and Experiential Marketing.',
        targets: [],
      },
    ],
  },
  {
    id: 'sb_q6',
    title: 'Question 6: Strategic Marketing Plan Using SOSTAC (25 Marks)',
    scenario:
      'Design an operational SOSTAC strategic marketing plan for Sheffield Brew’s entry into Ghana.',
    subQuestions: [
      {
        id: 'sb_q6a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Situation Analysis (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Synthesise Ghana’s attractive 18–34 youth/urban demand and digital reach against intense duopoly rivalry, distribution barriers, and herbal bitters substitutes.',
        targets: [],
      },
      {
        id: 'sb_q6b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Marketing Objectives using the SMART principle proposed by George T. Doran (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Specific, Measurable, Achievable, Relevant, Time-bound — e.g., achieve 3–5% market share within 5 years, establish distribution in 3 urban centres within 2 years, build 50% target awareness in 3 years, and reach break-even within 5 years.',
        targets: [],
      },
      {
        id: 'sb_q6c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Market Entry Strategy and Competitive Strategy (6 marks)',
        points: 6,
        rubricGuide: 'Model Answer: Entry via strategic distributor partnerships, contract brewing, or joint venture (grounded in International Market Entry Theory & Williamson’s Transaction Cost Economics); Competitive strategy combining Porter’s Differentiation and niche urban premium targeting.',
        targets: [],
      },
      {
        id: 'sb_q6d',
        label: 'd',
        type: 'ESSAY',
        prompt: 'Marketing Tactics using the Marketing Mix (4Ps) (7 marks)',
        points: 7,
        rubricGuide: 'Model Answer: Product (Sheffield Gold Lager / craft line with heritage branding), Price (premium penetration pricing above mainstream local lagers, below luxury imports), Place (upscale bars, clubs, restaurants, hotels, modern retail), Promotion (digital/social, influencers, music/nightlife & December in GH sponsorships).',
        targets: [],
      },
      {
        id: 'sb_q6e',
        label: 'e',
        type: 'ESSAY',
        prompt: 'Implementation Actions (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Phased operational roadmap — FDA/GSA/GRA approvals, signing local distributor/brewing partners, retail placement negotiations, IMC digital launch, and festival activations.',
        targets: [],
      },
    ],
  },
  {
    id: 'sb_q7',
    title: 'Question 7: Monitoring and Strategic Control (10 Marks)',
    scenario:
      'Design a post-entry performance monitoring and control system for Sheffield Brew in Ghana.',
    subQuestions: [
      {
        id: 'sb_q7a',
        label: 'a',
        type: 'ESSAY',
        prompt: 'Identify Key Performance Indicators (KPIs). (4 marks)',
        points: 4,
        rubricGuide: 'Model Answer: Market share (%), outlet distribution coverage, brand awareness (%), repeat purchase/retention rate, sales growth, gross/net profitability, and social engagement rate.',
        targets: [],
      },
      {
        id: 'sb_q7b',
        label: 'b',
        type: 'ESSAY',
        prompt: 'Recommend appropriate monitoring tools (e.g., retail audits, consumer surveys, digital analytics). (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Retail Audits (stock availability & sell-through), Consumer Surveys (awareness, perception, satisfaction), Digital Analytics (reach, engagement, CAC), plus financial/brand equity tracking.',
        targets: [],
      },
      {
        id: 'sb_q7c',
        label: 'c',
        type: 'ESSAY',
        prompt: 'Explain how these mechanisms support strategic learning and performance improvement. (3 marks)',
        points: 3,
        rubricGuide: 'Model Answer: Enables Uppsala-style incremental market learning, rapid price/channel adjustments, early detection of distributor bottlenecks, and ROI-driven budget reallocation.',
        targets: [],
      },
    ],
  },
];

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
  tier: 'Expert',
  title: 'Sheffield Brew Ghana — Strategic Marketing Plan Simulation',
  tagline: 'Execute a 4-section SOSTAC Strategic Marketing Plan for UK craft beer entry into Ghana',
  budgetCeiling: 150000,
  maxRounds: 4,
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
