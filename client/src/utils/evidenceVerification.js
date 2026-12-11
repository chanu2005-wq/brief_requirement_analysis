/**
 * Evidence verification utilities.
 *
 * Every extracted requirement must carry a verifiable quote from the original
 * request. These helpers normalise whitespace, casing and smart quotation
 * marks, then check whether a candidate evidence substring actually appears
 * in the source text.
 *
 * Rules:
 * - Never automatically approve a quote based on fuzzy similarity.
 * - If a quote fails verification, flag it as unverified.
 * - Only confirmed, verified requirements may enter the project brief.
 */

/**
 * Normalise a string for comparison: collapse whitespace, trim, convert
 * smart quotes to straight quotes, lowercase.
 */
function normalise(s) {
  if (typeof s !== 'string') return '';
  return s
    .replace(/[\u2018\u2019]/g, "'") // smart single quotes
    .replace(/[\u201C\u201D]/g, '"') // smart double quotes
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Check whether a candidate evidence quote appears in the source text.
 * Returns true only if the normalised candidate is a substring of the
 * normalised source.
 */
export function verifyEvidence(source, candidate) {
  if (!source || !candidate) return false;
  const normSource = normalise(source);
  const normCandidate = normalise(candidate);
  if (normCandidate.length === 0) return false;
  return normSource.includes(normCandidate);
}

/**
 * Extract the closest matching span from source for a given candidate,
 * with surrounding context. Returns null if not found.
 */
export function extractEvidenceSpan(source, candidate) {
  if (!source || !candidate) return null;
  const normSource = normalise(source);
  const normCandidate = normalise(candidate);
  const idx = normSource.indexOf(normCandidate);
  if (idx === -1) return null;
  const start = Math.max(0, idx - 20);
  const end = Math.min(source.length, idx + candidate.length + 20);
  return source.slice(start, end).trim();
}

/**
 * Mark each requirement with a verified flag based on evidence matching.
 * Requirements whose evidence cannot be found in the source are flagged
 * as unverified and must not be treated as confirmed.
 */
export function verifyRequirements(source, items) {
  return items.map((item) => {
    const isVerified = verifyEvidence(source, item.evidence || '');
    return { ...item, _evidenceVerified: isVerified };
  });
}
