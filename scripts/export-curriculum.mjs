// One-off migration: exports the Relationship Marketing curriculum from TourentHub
// into backend/prisma/data/relationshipMarketing.json
// Usage: node scripts/export-curriculum.mjs [path-to-old-relationshipMarketingCurriculum.js]
import fs from 'fs';
import path from 'path';
import { pathToFileURL, fileURLToPath } from 'url';
import { AUDIT_LAB } from './auditLabData.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] ||
  '/Users/z/Desktop/Projects/Prof_Projects/tourentHub/tourenthub-frontend/src/data/relationshipMarketingCurriculum.js';

// Copy to a temp .mjs so Node treats it as ESM without touching the original project
const tmp = path.join(here, '.tmp-curriculum.mjs');
fs.copyFileSync(src, tmp);
const mod = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);

const { METRIC_CATEGORIES, TOC_MODULES, SEEDED_TOC_QUESTIONS } = mod;

const questions = SEEDED_TOC_QUESTIONS.map((q) => ({
  ...q,
  scenario: q.scenarioText, // new platform field name
  subQuestions: (q.subQuestions || []).map((s) => ({
    ...s,
    // prompts/targets keep ids so saved answers stay stable
    targets: (s.targets || []).map((t) => ({ ...t }))
  }))
}));

const out = {
  title: 'Relationship Marketing Simulation',
  description: 'Nine curriculum modules, seeded case studies and calculation workbench: Market Share, Sales Growth, Acquisition, CAC & CLV, AIPT, Retention, Survival Rate, Lifetime Duration and P(Active).',
  intro: 'Select any module from the table of contents to review the formulas, then solve its case questions. Use the scratchpad calculator for working.',
  categories: METRIC_CATEGORIES,
  modules: TOC_MODULES,
  questions,
  auditLab: AUDIT_LAB
};

const dest = path.join(here, '..', 'prisma', 'data', 'relationshipMarketing.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out, null, 2));

const calc = questions.flatMap((q) => q.subQuestions).filter((s) => s.type === 'CALCULATION');
const auditTargets = AUDIT_LAB.questions.flatMap((q) => q.subQuestions).flatMap((s) => s.targets);
console.log(`Exported ${TOC_MODULES.length} modules, ${questions.length} questions, ` +
  `${questions.flatMap((q) => q.subQuestions).length} parts (${calc.length} calculation), ` +
  `${calc.flatMap((s) => s.targets).length} answer targets + ${auditTargets.length} auditLab targets -> ${dest}`);
