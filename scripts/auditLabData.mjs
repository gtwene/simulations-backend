// 19-Metric Marketing Audit Lab (extracted from TourentHub CohortSimulationPage.jsx)
// Server-verified calculation problems based on CASE_SCENARIO and CASE_SOLUTIONS.

export const AUDIT_LAB = {
  title: '19-Metric Marketing Audit Lab',
  brief: {
    title: 'Case Brief: TourentHub Africa Annual Marketing Audit',
    description:
      'Extract the raw figures from the data table below and enter them into the Workbench to perform your calculations.',
    companyName: 'TourentHub Africa',
    industry: 'Tourism & Travel Experiences Booking Platform',
    currency: 'GHS',
    dataGrid: [
      { label: 'Total Market Rev.', value: 'GHS 25,000,000' },
      { label: 'Market Sales Volume', value: '500,000 bookings' },
      { label: 'Company Revenue', value: 'GHS 4,000,000' },
      { label: 'Company Sales Volume', value: '80,000 bookings' },
      { label: 'Prior Revenue', value: 'GHS 3,200,000' },
      { label: 'Acquisition Spend', value: 'GHS 135,000' },
      { label: 'New Customers', value: '1,800 acquired' },
      { label: 'Target Prospects', value: '15,000 leads' },
      { label: 'Customers at Start', value: '1,200' },
      { label: 'Customers at End', value: '1,350' },
      { label: 'New in Period', value: '350' },
      { label: 'Observation Period', value: '12 months' },
      { label: 'Purchases in Period', value: '4,800' },
      { label: 'Gross Margin / Cust.', value: 'GHS 650.00' },
      { label: 'Discount Rate', value: '10%' },
      { label: 'Category Purchases / Cust.', value: '8' },
      { label: 'Brand Purchases / Cust.', value: '3.2' },
      { label: 'Category Spend (SOW)', value: 'GHS 2,400.00' },
      { label: 'Brand Spend', value: 'GHS 960.00' },
      { label: 'Satisfaction Score', value: '85 / 100' },
      { label: 'Organic Reach', value: '140,000' },
      { label: 'Paid Reach', value: '210,000' },
      { label: 'Likes / Comments / Shares', value: '18,500 / 4,200 / 3,100' },
      { label: 'Clicks', value: '9,200' },
      { label: 'Social Campaign Cost', value: 'GHS 30,000' },
      { label: 'Social Gross Margin', value: 'GHS 75,000' },
      { label: 'Repeat Engagement', value: '40%' },
      { label: 'Social NPS', value: '70' }
    ]
  },
  questions: [
    {
      id: 'audit-traditional',
      title: 'Traditional Marketing Metrics',
      scenario: 'Measure high-level market volume, revenue presence, and sales expansion.',
      subQuestions: [
        {
          id: 'marketShareRev',
          label: 'Market Share (Revenue %)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute Market Share (Revenue %) for TourentHub Africa.',
          formulaHint: 'Divide Company Revenue by Total Market Revenue and format as percentage.',
          officialWorking:
            '(Company Revenue / Total Market Revenue) × 100 => (GHS 4,000,000 / GHS 25,000,000) × 100 = 16.00%',
          targets: [
            {
              id: 'answer',
              label: 'Market Share (Revenue %)',
              unit: '%',
              expectedValue: 16.0,
              altValues: [0.16],
              workbenchType: 'marketShareRev'
            }
          ]
        },
        {
          id: 'marketShareUnits',
          label: 'Market Share (Volume %)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute Market Share (Volume %) for TourentHub Africa.',
          formulaHint: 'Divide Company Sales Volume by Total Market Sales Volume and format as percentage.',
          officialWorking:
            '(Company Sales Volume / Total Market Sales Volume) × 100 => (80,000 tours / 500,000 tours) × 100 = 16.00%',
          targets: [
            {
              id: 'answer',
              label: 'Market Share (Volume %)',
              unit: '%',
              expectedValue: 16.0,
              altValues: [0.16],
              workbenchType: 'marketShareUnits'
            }
          ]
        },
        {
          id: 'salesGrowth',
          label: 'Sales Growth Rate (%)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the Sales Growth Rate (%) from the prior period.',
          formulaHint: 'Calculate percentage difference between current revenue and prior revenue.',
          officialWorking:
            '((Sales_t - Sales_t-1) / Sales_t-1) × 100 => ((GHS 4,000,000 - GHS 3,200,000) / GHS 3,200,000) × 100 = 25.00%',
          targets: [
            {
              id: 'answer',
              label: 'Sales Growth Rate (%)',
              unit: '%',
              expectedValue: 25.0,
              altValues: [0.25],
              workbenchType: 'salesGrowth'
            }
          ]
        }
      ]
    },
    {
      id: 'audit-acquisition',
      title: 'Customer Acquisition Metrics',
      scenario: 'Evaluate conversion funnel yield and acquisition expense efficiency.',
      subQuestions: [
        {
          id: 'acquisitionRate',
          label: 'Acquisition Rate (Conversion %)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the Customer Acquisition Rate (%).',
          formulaHint: 'Calculate the proportion of targeted prospects that converted into customers.',
          officialWorking: '(New Customers / Prospects Targeted) × 100 => (1,800 / 15,000) × 100 = 12.00%',
          targets: [
            {
              id: 'answer',
              label: 'Acquisition Rate (Conversion %)',
              unit: '%',
              expectedValue: 12.0,
              altValues: [0.12],
              workbenchType: 'acquisitionRate'
            }
          ]
        },
        {
          id: 'cac',
          label: 'Customer Acquisition Cost (CAC GHS)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 1.0,
          prompt: 'Compute the Customer Acquisition Cost (CAC in GHS).',
          formulaHint: 'Compute the average marketing acquisition expenditure required per customer.',
          officialWorking: 'Total Acquisition Spend / New Customers => GHS 135,000 / 1,800 = GHS 75.00',
          targets: [
            {
              id: 'answer',
              label: 'Customer Acquisition Cost (CAC GHS)',
              unit: 'GHS',
              expectedValue: 75.0,
              altValues: [],
              workbenchType: 'cac'
            }
          ]
        }
      ]
    },
    {
      id: 'audit-activity',
      title: 'Customer Activity & Relationship Metrics',
      scenario: 'Core relationship marketing engine: retention, AIPT, survival rate, CLV, and wallet share.',
      subQuestions: [
        {
          id: 'aipt',
          label: 'Average Inter-purchase Time (AIPT Months)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the Average Inter-purchase Time (AIPT in months).',
          formulaHint:
            'Formula: (Number of Customers / Total Purchases) × Duration (e.g. 1/6 × 30 days = 5 days; or 30 days / 6 purchases = 5 days).',
          officialWorking:
            '(Number of Customers / Total Purchases) × Duration => (1,200 customers / 4,800 purchases) × 12 months = 3.00 months',
          targets: [
            {
              id: 'answer',
              label: 'Average Inter-purchase Time (AIPT Months)',
              unit: 'months',
              expectedValue: 3.0,
              altValues: [],
              workbenchType: 'aipt'
            }
          ]
        },
        {
          id: 'retentionRate',
          label: 'Customer Retention Rate (%)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.8,
          prompt: 'Compute the Customer Retention Rate (%).',
          formulaHint: 'Calculate retained customers (excluding new acquisitions) over starting population.',
          officialWorking:
            '((Customers_End - New) / Customers_Start) × 100 => ((1,350 - 350) / 1,200) × 100 = 83.33%',
          targets: [
            {
              id: 'answer',
              label: 'Customer Retention Rate (%)',
              unit: '%',
              expectedValue: 83.33,
              altValues: [0.8333],
              workbenchType: 'retentionRate'
            }
          ]
        },
        {
          id: 'defectionRate',
          label: 'Defection (Churn) Rate (%)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.8,
          prompt: 'Compute the Defection (Churn) Rate (%).',
          formulaHint: 'Compute customer loss rate (complement of retention rate).',
          officialWorking: '100% - Retention Rate => 100% - 83.33% = 16.67%',
          targets: [
            {
              id: 'answer',
              label: 'Defection (Churn) Rate (%)',
              unit: '%',
              expectedValue: 16.67,
              altValues: [0.1667],
              workbenchType: 'defectionRate'
            }
          ]
        },
        {
          id: 'survivalRateP2',
          label: 'Survival Rate Period 2 (SR_2 %)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 1.0,
          prompt: 'Compute the Survival Rate at Period 2 (%).',
          formulaHint: 'Compound retention survival probability across 2 successive periods.',
          officialWorking: '(Retention Rate)^2 × 100 => (0.8333)^2 × 100 = 69.44%',
          targets: [
            {
              id: 'answer',
              label: 'Survival Rate Period 2 (SR_2 %)',
              unit: '%',
              expectedValue: 69.44,
              altValues: [0.6944],
              workbenchType: 'survivalRateP2'
            }
          ]
        },
        {
          id: 'clv',
          label: 'Customer Lifetime Value (CLV GHS)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 30,
          prompt: 'Compute the Customer Lifetime Value (CLV in GHS).',
          formulaHint: 'Discounted gross customer margin stream factoring retention and CAC.',
          officialWorking:
            '[ Margin × r / (1 + d - r) ] - CAC => [ GHS 650 × 0.8333 / (1 + 0.10 - 0.8333) ] - GHS 75 = GHS 2,031 - GHS 75 ≈ GHS 1,956',
          targets: [
            {
              id: 'answer',
              label: 'Customer Lifetime Value (CLV GHS)',
              unit: 'GHS',
              expectedValue: 1956,
              altValues: [],
              workbenchType: 'clv'
            }
          ]
        },
        {
          id: 'pActive',
          label: 'P(Active) / Activity Ratio (Months)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the P(Active) / Activity Ratio.',
          formulaHint:
            'Formula: (Number of Customers / Total Purchases) × Duration (e.g. 1/6 × 30 days = 5 days; or 30 days / 6 purchases = 5 days).',
          officialWorking:
            '(Number of Customers / Number of Purchases) × Duration => (1,200 customers / 4,800 purchases) × 12 months = 3.00 months',
          targets: [
            {
              id: 'answer',
              label: 'P(Active) / Activity Ratio (Months)',
              unit: 'months',
              expectedValue: 3.0,
              altValues: [88.5, 90, 0.25, 5.0, 0.1667],
              workbenchType: 'pActive'
            }
          ]
        },
        {
          id: 'shareOfCategory',
          label: 'Share of Category (SOC %)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the Share of Category (SOC %).',
          formulaHint: 'Ratio of focal brand purchase transactions to total category purchases.',
          officialWorking: '(Brand Purchases / Total Category Purchases) × 100 => (3.2 / 8.0) × 100 = 40.00%',
          targets: [
            {
              id: 'answer',
              label: 'Share of Category (SOC %)',
              unit: '%',
              expectedValue: 40.0,
              altValues: [0.4],
              workbenchType: 'shareOfCategory'
            }
          ]
        },
        {
          id: 'sizeOfWallet',
          label: 'Size of Wallet (Category Potential GHS)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 10,
          prompt: 'Identify the Size of Wallet (Total Category Potential in GHS).',
          formulaHint: 'Customer total annual category spending capacity.',
          officialWorking: 'Total customer category spend in period => GHS 2,400.00',
          targets: [
            {
              id: 'answer',
              label: 'Size of Wallet (Category Potential GHS)',
              unit: 'GHS',
              expectedValue: 2400,
              altValues: [],
              workbenchType: 'sizeOfWallet'
            }
          ]
        },
        {
          id: 'shareOfWallet',
          label: 'Share of Wallet (SOW %)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the Share of Wallet (SOW %).',
          formulaHint: 'Percentage of customer category spending captured by the brand.',
          officialWorking: '(Brand Spend / Size of Wallet) × 100 => (GHS 960 / GHS 2,400) × 100 = 40.00%',
          targets: [
            {
              id: 'answer',
              label: 'Share of Wallet (SOW %)',
              unit: '%',
              expectedValue: 40.0,
              altValues: [0.4],
              workbenchType: 'shareOfWallet'
            }
          ]
        },
        {
          id: 'expectedShareOfWallet',
          label: 'Expected Share of Wallet (%)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 1.5,
          prompt: 'Compute the Expected Share of Wallet (%).',
          formulaHint: 'Projected future wallet share based on current share and satisfaction index.',
          officialWorking: 'SOW% × (0.6 + 0.5 × Satisfaction) => 40% × (0.6 + 0.5 × 0.85) = 40% × 1.025 = 41.00%',
          targets: [
            {
              id: 'answer',
              label: 'Expected Share of Wallet (%)',
              unit: '%',
              expectedValue: 41.0,
              altValues: [0.41],
              workbenchType: 'expectedShareOfWallet'
            }
          ]
        }
      ]
    },
    {
      id: 'audit-social',
      title: 'Social Media & Brand Advocacy Metrics',
      scenario: 'Digital audience footprint, engagement velocity, and social marketing ROI.',
      subQuestions: [
        {
          id: 'reach',
          label: 'Total Reach (Unique Audience)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 0,
          tolerance: 1000,
          prompt: 'Compute Total Reach (Unique Audience).',
          formulaHint: 'Aggregate organic and paid digital touchpoint impressions.',
          officialWorking: 'Organic Reach + Paid Reach => 140,000 + 210,000 = 350,000',
          targets: [
            {
              id: 'answer',
              label: 'Total Reach (Unique Audience)',
              unit: 'users',
              expectedValue: 350000,
              altValues: [],
              workbenchType: 'reach'
            }
          ]
        },
        {
          id: 'engagementRate',
          label: 'Engagement Rate (%)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 0.5,
          prompt: 'Compute the Social Media Engagement Rate (%).',
          formulaHint: 'Total user interactions relative to audience reach.',
          officialWorking: '(Total Interactions / Reach) × 100 => (35,000 / 350,000) × 100 = 10.00%',
          targets: [
            {
              id: 'answer',
              label: 'Engagement Rate (%)',
              unit: '%',
              expectedValue: 10.0,
              altValues: [0.1],
              workbenchType: 'engagementRate'
            }
          ]
        },
        {
          id: 'socialRoi',
          label: 'Social Media Campaign ROI (%)',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 1.0,
          prompt: 'Compute the Social Media Campaign ROI (%).',
          formulaHint: 'Net margin return produced by social campaign relative to cost.',
          officialWorking:
            '((Gross Margin - Cost) / Cost) × 100 => ((GHS 75,000 - GHS 30,000) / GHS 30,000) × 100 = 150.00%',
          targets: [
            {
              id: 'answer',
              label: 'Social Media Campaign ROI (%)',
              unit: '%',
              expectedValue: 150.0,
              altValues: [1.5],
              workbenchType: 'socialRoi'
            }
          ]
        },
        {
          id: 'loyaltyScore',
          label: 'Retention & Loyalty Advocacy Index',
          type: 'CALCULATION',
          points: 5,
          decimalPlaces: 2,
          tolerance: 1.0,
          prompt: 'Compute the Retention & Loyalty Advocacy Index.',
          formulaHint: 'Composite index of repeat engagement rate and customer NPS.',
          officialWorking: '(Repeat Eng.% × 0.5) + (NPS × 0.5) => (40 × 0.5) + (70 × 0.5) = 55.00',
          targets: [
            {
              id: 'answer',
              label: 'Retention & Loyalty Advocacy Index',
              unit: '/100',
              expectedValue: 55.0,
              altValues: [],
              workbenchType: 'loyaltyScore'
            }
          ]
        }
      ]
    }
  ]
};
