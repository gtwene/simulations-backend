// content = { intro, caseData: {headers, rows}, questions: [ { id, title, scenario, tableData, subQuestions: [
//   { id, label, prompt, type: 'CALCULATION'|'ESSAY', points, decimalPlaces, formulaHint, officialWorking, rubricGuide,
//     targets: [ { id, label, expectedValue, unit } ] } ] } ] }

// Remove answers/working before sending to students.
function stripQuestions(questions) {
  (questions || []).forEach((q) =>
    (q.subQuestions || []).forEach((s) => {
      delete s.officialWorking;
      delete s.rubricGuide;
      delete s.correctOptions;
      (s.targets || []).forEach((t) => { delete t.expectedValue; delete t.altValues; });
    })
  );
}

function sanitizeForStudent(content, revealSolutions = false) {
  if (!content || revealSolutions) return content;
  const copy = JSON.parse(JSON.stringify(content));
  stripQuestions(copy.questions);
  stripQuestions(copy.auditLab?.questions);
  stripQuestions(copy.gradedTest?.questions);
  return copy;
}

function findTarget(content, qId, sId, tId) {
  const all = [
    ...(content?.questions || []),
    ...(content?.auditLab?.questions || []),
    ...(content?.gradedTest?.questions || [])
  ];
  const q = all.find((x) => x.id === qId);
  const s = q?.subQuestions?.find((x) => x.id === sId);
  const t = s?.targets?.find((x) => x.id === tId);
  return { q, s, t };
}

module.exports = { sanitizeForStudent, findTarget };
