// Competitive Shared-Market Multiplayer Engine for Level 2 (ACPL)

const ACPL_BASELINE = {
  round: 0,
  label: 'Baseline',
  budget: 0,
  marketVolume: 500000,
  marketValue: 5000000,
  companyVolume: 80000,
  revenue: 800000,
  marketShare: 16.0,
  marketShareVolume: 16.0,
  sellingPrice: 10,
  variableCost: 6,
  grossProfit: 320000,
  netProfit: 320000,
  salesGrowth: 0,
  marketingExpRatio: 0,
  activeCustomers: 1350,
  outlets: 150,
  newCustomers: 0,
  defectedCustomers: 0,
  car: 0,
  cac: 0,
  retentionRate: 83.3,
  defectionRate: 16.7,
  aipt: 3.0,
  pActive: 0.83,
  survivalRate: 0.83,
  clv: 380,
  customerEquity: 513000,
  budgetCeiling: 100000,
};

const ACPL_CHANNELS = [
  { id: 'ch_social', name: 'Social media advertising', cost: 18000 },
  { id: 'ch_referrals', name: 'Referrals', cost: 12000 },
  { id: 'ch_sampling', name: 'Sampling', cost: 16000 },
  { id: 'ch_direct', name: 'Direct marketing', cost: 14000 },
  { id: 'ch_influencers', name: 'Influencers', cost: 18000 },
  { id: 'ch_retail', name: 'Retail promotions', cost: 15000 },
  { id: 'ch_corporate', name: 'Corporate partnerships', cost: 20000 },
];

const QUARTER_CEILINGS = { 1: 100000, 2: 120000, 3: 130000, 4: 150000 };
const REAL_ELEMENTS_BY_STAGE = {
  1: ['Product', 'Price', 'Place', 'Promotion'],
  2: ['Customer Acquisition', 'Customer Retention', 'Customer Margin'],
  3: ['Customer Needs', 'Customer Cost', 'Customer Convenience', 'Customer Communication'],
  4: ['Customer Acquisition', 'Customer Retention', 'Customer Survival', 'Customer Engagement'],
};

const ACTIVITY_EFFECTS = {
  q1_prod_quality: 'product',
  q1_prod_packaging: 'product',
  q1_prod_flavours: 'product',
  q1_prod_branding: 'brand',
  q1_prod_features: 'product',
  q1_price_maintain: 'price_maintain',
  q1_price_reduce: 'price_reduce',
  q1_price_increase: 'price_increase',
  q1_price_volume: 'price',
  q1_price_incentives: 'price',
  q1_place_outlets: 'place',
  q1_place_logistics: 'place',
  q1_place_supermarkets: 'place',
  q1_place_availability: 'place',
  q1_place_online: 'place',
  q1_promo_mass: 'promo',
  q1_promo_social: 'promo',
  q1_promo_sales: 'promo',
  q1_promo_influencers: 'promo',
  q1_promo_sampling: 'promo',
  q1_promo_outdoor: 'promo',
  q2_acq_ads: 'promo',
  q2_acq_ref: 'promo',
  q2_acq_sampling: 'promo',
  q2_acq_direct: 'promo',
  q2_acq_influencers: 'promo',
  q2_acq_retail: 'place',
  q2_acq_corp: 'promo',
  q2_ret_loyalty: 'retention',
  q2_ret_service: 'retention',
  q2_ret_recovery: 'recovery',
  q2_ret_personal: 'engagement',
  q2_ret_comm: 'comm',
  q2_margin_upsell: 'margin',
  q2_margin_cross: 'margin',
  q2_margin_premium: 'margin',
  q2_margin_cost: 'margin',
  q3_needs_research: 'needs',
  q3_needs_healthy: 'product',
  q3_needs_variety: 'product',
  q3_cost_bundles: 'price',
  q3_cost_discounts: 'price',
  q3_cost_loyalty: 'retention',
  q3_conv_delivery: 'convenience',
  q3_conv_supermarket: 'convenience',
  q3_conv_pack: 'convenience',
  q3_conv_digital: 'convenience',
  q3_comm_edu: 'comm',
  q3_comm_social: 'comm',
  q3_comm_direct: 'comm',
  q3_comm_feedback: 'engagement',
  q4_acq_targeted: 'promo',
  q4_acq_highclv: 'promo',
  q4_ret_vip: 'retention',
  q4_ret_winback: 'recovery',
  q4_surv_churn: 'survival',
  q4_surv_service: 'survival',
  q4_eng_community: 'engagement',
  q4_eng_bundles: 'engagement',
};

function acplStage(q) {
  return Math.min(Math.max(1, Number(q) || 1), 4);
}

function normalizeDecisions(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const selectedActivities = Array.isArray(d.selectedActivities) ? d.selectedActivities : [];
  const activityBudgets = {};
  for (const k of selectedActivities) {
    activityBudgets[k] = Math.max(0, Number(d.activityBudgets?.[k]) || 0);
  }
  return {
    selectedElements: Array.isArray(d.selectedElements) ? d.selectedElements : [],
    selectedActivities,
    activityBudgets,
    selectedChannels: Array.isArray(d.selectedChannels) ? d.selectedChannels : [],
    rationale: typeof d.rationale === 'string' ? d.rationale : '',
  };
}

function calcTotalBudget(d) {
  const actSum = Object.values(d.activityBudgets || {}).reduce((s, v) => s + Math.max(0, Number(v) || 0), 0);
  const chanSum = (d.selectedChannels || []).reduce((s, id) => {
    const ch = ACPL_CHANNELS.find((c) => c.id === id);
    return s + (ch ? ch.cost : 0);
  }, 0);
  return actSum + chanSum;
}

/**
 * Resolves a single quarter across all teams in a competitive shared market.
 * @param {Array} teams - Room teams array
 * @param {number} q - Current quarter (1..maxQuarters)
 * @param {Array} adminDistractors - Optional distractor element names from platform settings
 */
function resolveMultiplayerAcplQuarter(teams, q, adminDistractors = []) {
  const stage = acplStage(q);
  const ceiling = QUARTER_CEILINGS[stage] || 150000;
  const realNames = REAL_ELEMENTS_BY_STAGE[stage] || [];
  const distractorSet = new Set(
    (Array.isArray(adminDistractors) ? adminDistractors : [])
      .map((x) => (typeof x === 'string' ? x : x?.name))
      .filter(Boolean)
  );

  // External quarter modifiers
  const competitorPriceDrag = q === 1 ? 0.96 : 1.0;
  const adCostInflation = q === 2 ? 1.2 : 1.0;
  const rivalLoyaltyDrag = q === 3 ? -2.2 : 0;
  const opsCostLift = q >= 4 ? 1.08 : 1.0;

  // Step 1: Precompute each team's spend, price, and competitive attraction
  const pre = teams.map((team) => {
    const history = Array.isArray(team.roundsHistory) && team.roundsHistory.length > 0
      ? team.roundsHistory
      : [{ ...ACPL_BASELINE }];
    const prev = history[history.length - 1] || ACPL_BASELINE;
    const d = normalizeDecisions(team.pendingDecisions);
    const budget = Math.min(ceiling, calcTotalBudget(d));

    const chosenElements = d.selectedElements || [];
    const correctElements = chosenElements.filter((e) => realNames.includes(e));
    const wrongElements = chosenElements.filter((e) => distractorSet.has(e) || !realNames.includes(e));
    const missedElements = realNames.filter((e) => !chosenElements.includes(e));
    const elementScore = realNames.length
      ? Math.max(0, Math.round(((correctElements.length - wrongElements.length) / realNames.length) * 100))
      : 100;
    const distractorPenaltyFactor = Math.pow(0.88, wrongElements.length);

    const spendByEffect = {};
    for (const k of d.selectedActivities) {
      const eff = ACTIVITY_EFFECTS[k] || 'product';
      spendByEffect[eff] = (spendByEffect[eff] || 0) + Number(d.activityBudgets[k] || 0);
    }
    const channelSpend = (d.selectedChannels || []).reduce((sum, id) => {
      const ch = ACPL_CHANNELS.find((c) => c.id === id);
      return sum + (ch ? ch.cost : 0);
    }, 0);

    const acqSpend =
      (spendByEffect.promo || 0) +
      (spendByEffect.place || 0) * 0.5 +
      (spendByEffect.comm || 0) * 0.6 +
      (spendByEffect.convenience || 0) * 0.4 +
      channelSpend;

    const priceReduceSpend = spendByEffect.price_reduce || 0;
    const priceIncreaseSpend = spendByEffect.price_increase || 0;
    const priceMaintainSpend = spendByEffect.price_maintain || 0;
    const pricePromoSpend = spendByEffect.price || 0;
    const marginLift = ((spendByEffect.margin || 0) + (spendByEffect.brand || 0)) / 40000;
    const priceDelta =
      Math.min(1.5, (priceIncreaseSpend / 30000) * 0.8) -
      Math.min(1.2, (priceReduceSpend / 30000) * 0.6);
    const sellingPrice = Number(Math.max(7.5, 10 + marginLift * 0.8 + priceDelta).toFixed(2));

    // Competitive attraction score (determines share of shared customer pool)
    const rawAttractiveness =
      (40 +
        (acqSpend / 1000) * 1.4 +
        ((spendByEffect.product || 0) / 1000) * 0.6 +
        ((spendByEffect.brand || 0) / 1000) * 0.8 +
        (d.selectedChannels.length * 14)) *
      distractorPenaltyFactor;

    return {
      team,
      history,
      prev,
      d,
      budget,
      spendByEffect,
      channelSpend,
      acqSpend,
      priceReduceSpend,
      priceIncreaseSpend,
      priceMaintainSpend,
      pricePromoSpend,
      sellingPrice,
      rawAttractiveness,
      elementAudit: {
        selectedElements: chosenElements,
        correctElements,
        wrongElements,
        missedElements,
        elementScore,
      },
      distractorPenaltyFactor,
    };
  });

  // Step 2: Shared-market competitive averages
  const avgPrice = pre.reduce((s, p) => s + p.sellingPrice, 0) / Math.max(1, pre.length);
  const adjustedWeights = pre.map((p) => {
    const priceAdvantage = 1 + Math.max(-0.22, Math.min(0.28, (avgPrice - p.sellingPrice) * 0.14));
    return Math.max(10, p.rawAttractiveness * priceAdvantage);
  });
  const totalWeight = adjustedWeights.reduce((s, w) => s + w, 0) || 1;
  const totalPoolNewCustomers = Math.round(380 * pre.length * competitorPriceDrag);
  const scaleFactor = Math.max(1, pre.length / 3);
  const baseMarketValue = (pre[0]?.prev?.marketValue || 5000000) * 1.07;
  const marketValue = Math.round(baseMarketValue * (q === 1 ? scaleFactor : 1));
  const baseMarketVolume = (pre[0]?.prev?.marketVolume || 500000) * 1.07;
  const marketVolume = Math.round(baseMarketVolume * (q === 1 ? scaleFactor : 1));

  // Step 3: Compute each team's quarter outcome
  return pre.map((p, idx) => {
    const shareOfNew = adjustedWeights[idx] / totalWeight;
    const soloNew = Math.round(
      (550 + (p.d.selectedChannels?.length || 0) * 120) *
        (1 - Math.exp(-p.acqSpend / (32000 * adCostInflation))) *
        competitorPriceDrag *
        p.distractorPenaltyFactor
    );
    const newCustomers = Math.max(30, Math.round(0.55 * (totalPoolNewCustomers * shareOfNew) + 0.45 * soloNew));

    const sbe = p.spendByEffect;
    const retSpend =
      (sbe.retention || 0) +
      (sbe.engagement || 0) * 0.8 +
      (sbe.recovery || 0) * 0.9 +
      (sbe.needs || 0) * 0.5 +
      (sbe.product || 0) * 0.4 +
      (sbe.survival || 0) * 0.85;

    let retentionRate = 82.0 + 13.5 * (1 - Math.exp(-retSpend / 55000)) + rivalLoyaltyDrag;
    retentionRate = Number(Math.min(96.5, Math.max(70.0, retentionRate)).toFixed(1));
    const defectionRate = Number((100 - retentionRate).toFixed(1));

    const retainedCustomers = Math.round((p.prev.activeCustomers || 1350) * (retentionRate / 100));
    const defectedCustomers = Math.max(0, (p.prev.activeCustomers || 1350) - retainedCustomers);
    const activeCustomers = retainedCustomers + newCustomers;

    const aiptReduction = 0.95 * (1 - Math.exp(-((sbe.engagement || 0) + (sbe.convenience || 0)) / 45000));
    const aipt = Number(Math.max(1.8, 3.0 - aiptReduction).toFixed(2));
    const pActive = Number(Math.min(0.96, Math.max(0.68, retentionRate / 100)).toFixed(2));

    const prospectPool = 5000;
    const car = Number(((newCustomers / prospectPool) * 100).toFixed(1));
    const effectiveAcqOutlay = Math.max(1000, p.acqSpend || p.budget * 0.5 || 15000);
    const cac = Number((effectiveAcqOutlay / Math.max(1, newCustomers)).toFixed(1));

    const priceVolumeFactor =
      1 +
      (p.pricePromoSpend > 0 ? 0.04 : 0) +
      Math.min(0.08, (p.priceReduceSpend / 30000) * 0.06) +
      Math.min(0.02, (p.priceMaintainSpend / 30000) * 0.01) -
      Math.min(0.06, (p.priceIncreaseSpend / 30000) * 0.04) +
      Math.max(-0.08, Math.min(0.1, (avgPrice - p.sellingPrice) * 0.05));

    const unitsPerCustomer = Number((52 + (sbe.product || 0) / 8000 + (sbe.margin || 0) / 9000).toFixed(1));
    const companyVolume = Math.round(activeCustomers * unitsPerCustomer * priceVolumeFactor * competitorPriceDrag);
    const variableCost = Number((6 * opsCostLift).toFixed(2));
    const revenue = Math.round(companyVolume * p.sellingPrice);
    const cogs = Math.round(companyVolume * variableCost);
    const grossProfit = revenue - cogs;
    const netProfit = Math.round(grossProfit - p.budget);

    const marketShare = Number(Math.min(60, (revenue / marketValue) * 100).toFixed(1));
    const marketShareVolume = Number(Math.min(60, (companyVolume / marketVolume) * 100).toFixed(1));
    const salesGrowth = p.prev.revenue > 0 ? Number((((revenue - p.prev.revenue) / p.prev.revenue) * 100).toFixed(2)) : 0;
    const marketingExpRatio = revenue > 0 ? Number(((p.budget / revenue) * 100).toFixed(2)) : 0;
    const outlets = Math.round((p.prev.outlets || 150) + (sbe.place || 0) / 1400);

    const contributionPerCustomer = Math.max(80, (grossProfit / Math.max(1, activeCustomers)) * 0.48);
    const rRate = retentionRate / 100;
    const discountRate = 0.05;
    const clv = Math.round((contributionPerCustomer * rRate) / Math.max(0.06, 1 + discountRate - rRate) - cac * 0.5);
    const customerEquity = Math.round(activeCustomers * clv);

    const snapshot = {
      round: q,
      label: `Q${q}`,
      budget: p.budget,
      departmentBudgets: p.d.activityBudgets,
      activeInitiatives: p.d.selectedChannels,
      rationale: p.d.rationale,
      elementAudit: p.elementAudit,
      marketVolume,
      marketValue,
      companyVolume,
      revenue,
      marketShare,
      marketShareVolume,
      sellingPrice: p.sellingPrice,
      variableCost,
      grossProfit,
      netProfit,
      salesGrowth,
      marketingExpRatio,
      activeCustomers,
      outlets,
      newCustomers,
      defectedCustomers,
      car,
      cac,
      retentionRate,
      defectionRate,
      aipt,
      pActive,
      survivalRate: pActive,
      clv,
      customerEquity,
      budgetCeiling: ceiling,
    };

    return {
      ...p.team,
      roundsHistory: [...p.history, snapshot],
      pendingDecisions: null,
      submittedRound: null,
    };
  });
}

module.exports = {
  ACPL_BASELINE,
  resolveMultiplayerAcplQuarter,
};
