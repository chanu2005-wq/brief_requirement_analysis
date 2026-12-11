/**
 * Canonical clarification questions helpers shared by ClientQuestions and
 * ProjectBriefEditor.
 */

/**
 * Derive initial clarification questions from an analysis's unresolved
 * items: unclear non-functional requirements and clarification-type risks.
 */
export function generateClarificationQuestions(analysis) {
  if (!analysis) return [];
  const questions = [];

  (analysis.nonFunctionalRequirements || [])
    .filter((item) => item.status === 'unclear')
    .forEach((item) => {
      questions.push({
        id: `q-unclear-${item.id}`,
        question: `Could you clarify: "${item.requirement}"?`,
        priority: 'Medium',
        relatedRequirement: item.requirement,
        sourceItemId: item.id,
        sourceType: 'unclear',
        evidence: item.evidence || '',
        why:
          'This item was worded ambiguously in the original request. Confirming the detail now avoids rework later.',
      });
    });

  (analysis.risksAndClarifications || [])
    .filter((item) => item.type === 'clarification')
    .forEach((item) => {
      questions.push({
        id: `q-clar-${item.id}`,
        question: item.question,
        priority: item.priority || 'Medium',
        relatedRequirement: item.relatedRequirement || 'Unclear requirement',
        sourceItemId: item.id,
        sourceType: 'clarification',
        evidence: '',
        why:
          'This was flagged as missing information in the client request. The client needs to confirm it before development.',
      });
    });

  return questions;
}

/**
 * Return the canonical list of questions for an analysis.
 *
 * - If `analysis.questions` is non-empty, return those saved questions.
 * - If `analysis.questionsInitialized` is true and `analysis.questions` is empty,
 *   the user intentionally cleared all questions — return `[]` without regenerating.
 * - Otherwise (uninitialized legacy/new analysis), derive initial questions once.
 */
export function getCanonicalQuestions(analysis) {
  if (!analysis) return [];
  const saved = Array.isArray(analysis.questions) ? analysis.questions : [];
  if (saved.length > 0) {
    return saved.map((q) => ({ ...q }));
  }
  if (analysis.questionsInitialized === true) {
    return [];
  }
  return generateClarificationQuestions(analysis);
}

/**
 * Normalize a questions array for PATCH /api/analyses/:id.
 */
export function sanitizeQuestionsPayload(list) {
  return (list || []).map((q, idx) => ({
    id: String(q.id || `q-${idx + 1}`),
    question: String(q.question ?? ''),
    priority: String(q.priority || 'Medium'),
    relatedRequirement: String(q.relatedRequirement ?? ''),
    sourceItemId: String(q.sourceItemId || q.id || `q-${idx + 1}`),
    sourceType: String(q.sourceType || 'manual'),
    evidence: String(q.evidence ?? ''),
    why: String(q.why ?? ''),
  }));
}
