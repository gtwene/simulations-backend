const ms = (id, label, prompt, points, options, correctOptions, rubricGuide) => ({
  id,
  label,
  type: 'MULTI_SELECT',
  prompt,
  points,
  options: options.map(([oid, text]) => ({ id: oid, label: text })),
  correctOptions,
  rubricGuide,
  targets: [],
});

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
      ms(
        'sb_q1a',
        'a',
        'Select the most appropriate anchor strategic marketing planning framework to guide Sheffield Brew’s Ghana entry. (2 marks)',
        2,
        [
          ['sostac', 'SOSTAC Marketing Planning Framework (Paul R. Smith)'],
          ['bcg', 'BCG Growth-Share Matrix'],
          ['maslow', 'Maslow’s Hierarchy of Needs'],
          ['eoq', 'Economic Order Quantity (EOQ) Model'],
        ],
        ['sostac'],
        'Model Answer: The SOSTAC Marketing Planning Framework developed by Paul R. Smith (Situation Analysis, Objectives, Strategy, Tactics, Action, and Control).'
      ),
      ms(
        'sb_q1b',
        'b',
        'Select the reasons why this framework is relevant to international market entry decisions. (4 marks)',
        4,
        [
          ['seq', 'Converts environmental diagnosis into SMART objectives, entry strategy & 4Ps tactics'],
          ['theory', 'Integrates Market Orientation Theory and Customer Value Proposition Theory'],
          ['payroll', 'Replaces statutory payroll and excise tax filings with GRA'],
          ['no_research', 'Eliminates the need to study local competitors or consumer preferences'],
        ],
        ['seq', 'theory'],
        'Model Answer: Structures international entry logically from environmental diagnosis to clear SMART targets, entry mode selection, 4Ps adaptation, and control.'
      ),
      ms(
        'sb_q1c',
        'c',
        'Select the correct chronological stages of the SOSTAC strategic marketing planning process. (4 marks)',
        4,
        [
          ['sit', 'Situation Analysis & SMART Objectives'],
          ['strat', 'Strategy, 4Ps Tactics & Action Implementation'],
          ['ctrl', 'Control, Retail Audits & Performance Monitoring'],
          ['audit_only', 'Fixed Asset Depreciation & Warehouse Pest Control'],
        ],
        ['sit', 'strat', 'ctrl'],
        'Model Answer: Sequential 6-stage architecture: Situation Analysis → Objectives → Strategy → Tactics → Action → Control.'
      ),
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
      ms(
        'sb_q2a',
        'a',
        'Select the accurate Political and Regulatory factors affecting breweries in Ghana. (3 marks)',
        3,
        [
          ['reg', 'Mandatory compliance with FDA, GSA, and GRA (excise taxes, ad rules & health warnings)'],
          ['fdi', 'Stable democracy encouraging foreign direct investment with local content rules'],
          ['ban', 'Total nationwide prohibition on all beer advertising and brewing'],
          ['unreg', 'Zero licensing or product standard checks required for imported beer'],
        ],
        ['reg', 'fdi'],
        'Model Answer: Stable democracy encouraging FDI, moderated by structured compliance with FDA, GSA, and GRA.'
      ),
      ms(
        'sb_q2b',
        'b',
        'Select the accurate Economic conditions influencing beer consumption in Ghana. (3 marks)',
        3,
        [
          ['inf', 'Inflation eased from a 23.8% peak in 2024 to ~3% in Q1 2026'],
          ['mid', 'Expanding middle class and growing nightlife/tourism economy'],
          ['deflation', 'Persistent 15% deflation shrinking all hospitality spending'],
          ['zero_sens', 'Complete absence of consumer price sensitivity'],
        ],
        ['inf', 'mid'],
        'Model Answer: Macroeconomic stabilisation (inflation easing from 23.8% to ~3%), expanding middle class, and growing nightlife/tourism demand.'
      ),
      ms(
        'sb_q2c',
        'c',
        'Select the accurate Socio-Cultural trends affecting alcohol consumption in Ghana. (3 marks)',
        3,
        [
          ['youth', 'Median age ~21 with 9–10M core 18–34 consumers and ~70% adult alcohol consumption'],
          ['dec', '"December in GH" cultural festivals, music, football & nightlife driving seasonal spikes'],
          ['elderly', 'Over 65% of beer buyers are retirees aged 65+ in rural villages'],
          ['rural_only', '90% of alcohol consumption occurs in rural agricultural zones'],
        ],
        ['youth', 'dec'],
        'Model Answer: 70% adult alcohol consumption, youth-heavy 18–34 demographic, and "December in GH" cultural/nightlife spikes.'
      ),
      ms(
        'sb_q2d',
        'd',
        'Select the Technological & Digital facts shaping marketing opportunities in Ghana. (3 marks)',
        3,
        [
          ['net', '26.3M internet users (74.6%) and 8.6M social media users'],
          ['inf_m', 'Strong potential for digital advertising, influencer marketing & community building'],
          ['offline', 'Under 5% internet penetration requiring print-only newspapers'],
          ['no_social', 'Social media platforms are blocked nationwide'],
        ],
        ['net', 'inf_m'],
        'Model Answer: 26.3M internet users (74.6%) and 8.6M social media users enable high-leverage digital & influencer campaigns.'
      ),
      ms(
        'sb_q2e',
        'e',
        'Select the valid Strategic Implications of these PESTEL factors for Sheffield Brew. (3 marks)',
        3,
        [
          ['comply', 'Secure FDA/GSA/GRA approvals early and partner with local distributors'],
          ['dig', 'Deploy digital-first urban marketing & "December in GH" festival activations'],
          ['luxury_only', 'Ignore urban nightlife and sell only in unbranded bulk drums'],
          ['skip_tax', 'Bypass excise tax registration by selling exclusively online'],
        ],
        ['comply', 'dig'],
        'Model Answer: Early FDA/GSA/GRA compliance, local distributor partnerships, digital-first urban marketing, and seasonal festival activation.'
      ),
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
      ms(
        'sb_q3a',
        'a',
        'Evaluate the Threat of New Entrants in the Ghanaian beer industry. (3 marks)',
        3,
        [
          ['mod', 'Moderate — FDI openness offset by incumbent distribution control, brand loyalty & licensing'],
          ['negl', 'Very Low / Impossible — foreign breweries are legally banned from entering Ghana'],
          ['free', 'Extremely High — zero capital, licensing, or distribution barriers exist'],
        ],
        ['mod'],
        'Model Answer: Moderate — attractive market and FDI openness, but incumbent distribution control, brand loyalty, and regulatory licensing create barriers.'
      ),
      ms(
        'sb_q3b',
        'b',
        'Evaluate the Bargaining Power of Suppliers. (3 marks)',
        3,
        [
          ['lowmod', 'Low to Moderate — inputs like barley, sorghum & packaging can be diversified locally/imported'],
          ['monop', 'Extreme — a single local farm controls 100% of Ghana’s glass bottles and barley'],
          ['zero', 'Non-existent — beer brewing requires no agricultural or packaging inputs'],
        ],
        ['lowmod'],
        'Model Answer: Low to Moderate — diversification between imported barley and locally sourced sorghum reduces single-supplier power.'
      ),
      ms(
        'sb_q3c',
        'c',
        'Evaluate the Bargaining Power of Buyers. (3 marks)',
        3,
        [
          ['bmod', 'Moderate — consumers are price-sensitive yet show strong loyalty to cultural brands'],
          ['bhigh', 'Absolute — buyers dictate factory gate prices with zero brand loyalty'],
          ['blow', 'Zero — consumers never compare prices across beer or bitters brands'],
        ],
        ['bmod'],
        'Model Answer: Moderate — price sensitivity due to income constraints is balanced by strong loyalty to established brands.'
      ),
      ms(
        'sb_q3d',
        'd',
        'Evaluate the Threat of Substitute Products. (3 marks)',
        3,
        [
          ['shigh', 'High — strong alternatives from palm wine, akpeteshie, herbal bitters (Kasapreko) & energy drinks'],
          ['slow', 'Very Low — no traditional or herbal alcoholic substitutes exist in West Africa'],
          ['snone', 'Zero — consumers only drink imported UK craft lagers'],
        ],
        ['shigh'],
        'Model Answer: High — palm wine, akpeteshie, herbal/aphrodisiac bitters, and energy drinks create intense substitute pressure.'
      ),
      ms(
        'sb_q3e',
        'e',
        'Evaluate the Intensity of Competitive Rivalry. (3 marks)',
        3,
        [
          ['rhigh', 'High — concentrated leadership by Guinness Ghana (50%+) and Accra Brewery (30–40%)'],
          ['rlow', 'Low — no major breweries operate in Ghana'],
          ['rmon', 'Zero rivalry — one state monopoly owns 100% of all beer and bitters brands'],
        ],
        ['rhigh'],
        'Model Answer: High — concentrated duopoly leadership by Guinness Ghana and Accra Brewery with deep distribution and sponsorship budgets.'
      ),
    ],
  },
  {
    id: 'sb_q4',
    title: 'Question 4: Internal Strategic Assessment — SWOT (10 Marks)',
    scenario:
      'Synthesise Sheffield Brew’s internal capabilities and external Ghanaian market realities into a SWOT analysis.',
    subQuestions: [
      ms(
        'sb_q4a',
        'a',
        'Select Sheffield Brew’s true Internal Strengths. (2 marks)',
        2,
        [
          ['her', 'British brewing heritage, 4 differentiated brands & Asian market-entry experience'],
          ['tech', 'Skilled brewing team with proprietary brewing techniques'],
          ['gh_net', 'Owns 50%+ of Ghana’s beer distribution trucks and pubs'],
          ['bitters', 'Market leader in West African herbal bitters'],
        ],
        ['her', 'tech'],
        'Model Answer: British brewing heritage, four differentiated core brands, unique brewing techniques, and prior Asian internationalisation experience.'
      ),
      ms(
        'sb_q4b',
        'b',
        'Select Sheffield Brew’s true Internal Weaknesses for Ghana entry. (2 marks)',
        2,
        [
          ['aware', 'Barely known in Ghana with zero local distribution networks or partnerships'],
          ['scale', 'Mid-tier scale compared to global giants like Diageo/Castel and AB InBev'],
          ['too_big', 'Excessive over-familiarity among rural Ghanaian palm-wine drinkers'],
          ['no_prod', 'Has no existing beer brands or brewing facilities in the UK'],
        ],
        ['aware', 'scale'],
        'Model Answer: Low/zero brand awareness in Ghana, lack of local distribution networks, absence of local partnerships, and mid-tier scale.'
      ),
      ms(
        'sb_q4c',
        'c',
        'Select valid External Opportunities in Ghana. (3 marks)',
        3,
        [
          ['opp1', 'Youthful population (median age 21), expanding nightlife & growing premium beer segment'],
          ['opp2', 'Rising tourism and African diaspora demand during "December in GH"'],
          ['opp3', 'Declining internet access forcing competitors offline'],
          ['opp4', 'Elimination of all rival breweries in Accra'],
        ],
        ['opp1', 'opp2'],
        'Model Answer: Youthful population, expanding urban nightlife economy, premium beer segment growth, and "December in GH" tourism/diaspora demand.'
      ),
      ms(
        'sb_q4d',
        'd',
        'Select valid External Threats in Ghana. (3 marks)',
        3,
        [
          ['thr1', 'Strong incumbent loyalty (Guinness Ghana & Accra Brewery) squeezing new-entrant margins'],
          ['thr2', 'Regulatory/excise tax shifts and high substitute pressure (bitters, akpeteshie)'],
          ['thr3', 'Mandatory requirement to give away 100% of beer for free'],
          ['thr4', 'Complete lack of any alcohol consumption in Ghanaian cities'],
        ],
        ['thr1', 'thr2'],
        'Model Answer: Dominant incumbents, excise/regulatory policy shifts, and high substitute pressure from bitters and local spirits.'
      ),
    ],
  },
  {
    id: 'sb_q5',
    title: 'Question 5: Market Segmentation, Targeting & Positioning — STP (15 Marks)',
    scenario:
      'Apply the STP framework to define how Sheffield Brew should segment, target, and position its brand in Ghana.',
    subQuestions: [
      ms(
        'sb_q5a',
        'a',
        'Select the relevant Segmentation Variables for Sheffield Brew in Ghana. (4 marks)',
        4,
        [
          ['dem', 'Demographic (18–34 urban youth/professionals) & Geographic (Accra, Kumasi, Takoradi, Cape Coast)'],
          ['psy', 'Psychographic (nightlife enthusiasts, aspirational) & Behavioural (premium/craft seekers)'],
          ['astro', 'Astrological birth-sign segmentation only'],
          ['climate', 'Snowfall-region segmentation'],
        ],
        ['dem', 'psy'],
        'Model Answer: Demographic (18–34), Geographic (Accra, Kumasi, Sekondi-Takoradi, Cape Coast), Psychographic (nightlife/aspirational), Behavioural (premium seekers).'
      ),
      ms(
        'sb_q5b',
        'b',
        'Select the recommended Target Market Segment. (4 marks)',
        4,
        [
          ['tgt', 'Young urban professionals, nightlife consumers & returning diaspora aged 21–35'],
          ['rural', 'Price-sensitive rural non-drinkers aged 65+'],
          ['children', 'Primary school students under 15'],
        ],
        ['tgt'],
        'Model Answer: Young urban professionals, aspirational nightlife consumers, and returning diaspora aged 21–35 in Accra, Kumasi, and Sekondi-Takoradi.'
      ),
      ms(
        'sb_q5c',
        'c',
        'Select the most effective Positioning Strategy for Sheffield Brew. (4 marks)',
        4,
        [
          ['pos', 'Premium international craft-style beer with authentic British brewing heritage'],
          ['cheap', 'Ultra-cheap commodity sachet spirit competing on lowest price with akpeteshie'],
          ['med', 'Herbal medicinal aphrodisiac tonic'],
        ],
        ['pos'],
        'Model Answer: Authentic, premium international British craft-style beer offering distinctive flavour and social prestige.'
      ),
      ms(
        'sb_q5d',
        'd',
        'Select the marketing theories that support this positioning strategy. (3 marks)',
        3,
        [
          ['ries', 'Al Ries & Jack Trout Positioning Theory (owning "British craft heritage" in the mind)'],
          ['cct', 'Consumer Culture Theory & Experiential Marketing'],
          ['malthus', 'Malthusian Agricultural Subsistence Theory'],
        ],
        ['ries', 'cct'],
        'Model Answer: Ries & Trout Positioning Theory, Consumer Culture Theory, and Experiential Marketing.'
      ),
    ],
  },
  {
    id: 'sb_q6',
    title: 'Question 6: Strategic Marketing Plan Using SOSTAC (25 Marks)',
    scenario:
      'Design an operational SOSTAC strategic marketing plan for Sheffield Brew’s entry into Ghana.',
    subQuestions: [
      ms(
        'sb_q6a',
        'a',
        'Select the key Situation Analysis takeaways for Sheffield Brew. (4 marks)',
        4,
        [
          ['sa1', 'Attractive 18–34 urban demand & high digital reach vs. duopoly rivalry & distribution barriers'],
          ['sa2', 'Bitters and local spirits create strong substitute pressure requiring differentiated positioning'],
          ['sa3', 'Sheffield Brew already owns 40% of Ghana’s beer market'],
        ],
        ['sa1', 'sa2'],
        'Model Answer: Attractive urban/digital demand vs. intense duopoly rivalry, distribution barriers, and herbal bitters substitutes.'
      ),
      ms(
        'sb_q6b',
        'b',
        'Select valid SMART Marketing Objectives (George T. Doran). (4 marks)',
        4,
        [
          ['obj1', 'Achieve 3–5% market share within 5 years & distribution in 3 urban centres within 2 years'],
          ['obj2', 'Build 50% brand awareness among target consumers within 3 years & break-even in 5 years'],
          ['obj3', 'Become somewhat popular everywhere someday without measurable targets'],
        ],
        ['obj1', 'obj2'],
        'Model Answer: 3–5% market share in 5 years, 3 urban centres in 2 years, 50% target awareness in 3 years, and break-even in 5 years.'
      ),
      ms(
        'sb_q6c',
        'c',
        'Select the recommended Market Entry & Competitive Strategies. (6 marks)',
        6,
        [
          ['ent1', 'Strategic distributor partnerships, contract brewing, or joint venture entry'],
          ['ent2', 'Porter’s Differentiation strategy + niche urban premium targeting'],
          ['ent3', 'Unassisted solo greenfield factory build without local partners or licenses'],
        ],
        ['ent1', 'ent2'],
        'Model Answer: Strategic distributor partnerships, contract brewing, or joint venture; Differentiation + niche urban premium targeting.'
      ),
      ms(
        'sb_q6d',
        'd',
        'Select the appropriate Marketing Mix (4Ps) Tactics. (7 marks)',
        7,
        [
          ['p_prod', 'Product & Price: Heritage craft lagers/ales with premium penetration pricing'],
          ['p_place', 'Place & Promotion: Upscale bars/hotels/retail + digital, influencers & December in GH events'],
          ['p_bad', 'Sell exclusively in unlabelled plastic bags at zero margin'],
        ],
        ['p_prod', 'p_place'],
        'Model Answer: Product (heritage craft line), Price (premium penetration), Place (bars, clubs, restaurants, hotels, modern retail), Promotion (digital, influencers, festivals).'
      ),
      ms(
        'sb_q6e',
        'e',
        'Select the critical Implementation Actions. (4 marks)',
        4,
        [
          ['act1', 'Secure FDA/GSA/GRA approvals and sign local distributor/brewing partners'],
          ['act2', 'Launch IMC digital campaign, festival sponsorships & retail placements'],
          ['act3', 'Discontinue all digital and retail activity immediately after Week 1'],
        ],
        ['act1', 'act2'],
        'Model Answer: Phased operational roadmap — FDA/GSA/GRA approvals, local partner contracts, retail placements, and IMC launch.'
      ),
    ],
  },
  {
    id: 'sb_q7',
    title: 'Question 7: Monitoring and Strategic Control (10 Marks)',
    scenario:
      'Design a post-entry performance monitoring and control system for Sheffield Brew in Ghana.',
    subQuestions: [
      ms(
        'sb_q7a',
        'a',
        'Select the core Key Performance Indicators (KPIs) to track. (4 marks)',
        4,
        [
          ['kpi1', 'Market share (%), outlet distribution coverage & brand awareness (%)'],
          ['kpi2', 'Repeat purchase/retention rate, sales growth, profitability & social engagement'],
          ['kpi3', 'Daily rainfall levels in Sheffield, UK'],
        ],
        ['kpi1', 'kpi2'],
        'Model Answer: Market share, outlet coverage, brand awareness, retention rate, sales growth, profitability, and social engagement.'
      ),
      ms(
        'sb_q7b',
        'b',
        'Select the appropriate Monitoring Tools. (3 marks)',
        3,
        [
          ['tl1', 'Retail Audits (stock & sell-through) and Consumer Surveys (awareness & satisfaction)'],
          ['tl2', 'Digital Analytics (social engagement & CAC) and Brand Equity tracking'],
          ['tl3', 'Guesswork without any sales or distributor data'],
        ],
        ['tl1', 'tl2'],
        'Model Answer: Retail Audits, Consumer Surveys, Digital Analytics, and financial/brand equity tracking.'
      ),
      ms(
        'sb_q7c',
        'c',
        'Select how these control mechanisms support strategic learning. (3 marks)',
        3,
        [
          ['lrn1', 'Enables Uppsala-style incremental learning and rapid price/channel adjustments'],
          ['lrn2', 'Detects distributor bottlenecks early and guides ROI-driven budget reallocation'],
          ['lrn3', 'Locks strategy permanently so management can never adapt after launch'],
        ],
        ['lrn1', 'lrn2'],
        'Model Answer: Enables incremental market learning, rapid adjustments, bottleneck detection, and ROI-driven budget reallocation.'
      ),
    ],
  },
];

module.exports = { QUESTIONS };
