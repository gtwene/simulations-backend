// Strict numeric answer checking (done on the SERVER so answers never leak).
// "40", "40.00", "40%" and "40.00%" are all treated as 40.00.
// Only the author's declared alternative forms (e.g. 0.4 for 40%) are accepted;
// any other scale error (e.g. 4000 for 40%) is WRONG.
function parseAnswer(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw).replace(/,/g, '').replace(/%/g, '').replace(/GH[₵C]?|GHS/gi, '').trim();
  if (cleaned === '' || !/^-?\d*\.?\d+$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

function checkNumeric(raw, expected, decimalPlaces = 2, opts = {}) {
  const value = parseAnswer(raw);
  if (Number.isNaN(value)) return false;
  const tolerance = Math.max(Number(opts.tolerance) || 0, 0.5 * Math.pow(10, -decimalPlaces));
  const candidates = [Number(expected), ...(opts.altValues || []).map(Number)];
  return candidates.some((c) => {
    // alternatives (e.g. 0.4) are small numbers: scale tolerance down proportionally
    const tol = c === Number(expected) ? tolerance : Math.min(tolerance, 0.5 * Math.pow(10, -Math.max(decimalPlaces, 2)) * Math.max(1, Math.abs(c)));
    return Math.abs(value - c) <= tol + 1e-9;
  });
}

module.exports = { parseAnswer, checkNumeric };
