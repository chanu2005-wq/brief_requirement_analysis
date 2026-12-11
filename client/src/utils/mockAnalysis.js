/**
 * Mock analysis generator.
 *
 * WARNING: This is a DEMO / placeholder implementation. It performs naive
 * keyword-based extraction and does NOT call any AI model. It exists so the
 * frontend flow can be demonstrated without a backend.
 *
 * TODO: Replace with a call to POST /api/analysis (see src/services/api.js)
 * once the backend implements it. Every output field must be backed by real
 * AI extraction with evidence quotes from the source text.
 */

export function generateMockAnalysis(requestText) {
  const text = requestText || '';
  const lower = text.toLowerCase();

  // Naive sentence splitter
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const evidenceQuote = (snippet) => {
    const idx = lower.indexOf(snippet.toLowerCase());
    if (idx === -1) return snippet;
    const start = Math.max(0, idx - 20);
    const end = Math.min(text.length, idx + snippet.length + 20);
    return text.slice(start, end).trim();
  };

  const summary =
    text.length > 200
      ? `${text.slice(0, 200)}…`
      : text || 'No request text provided.';

  // --- Functional Requirements (things the system should DO) ---
  const functionalKeywords = [
    'form', 'login', 'sign up', 'register', 'contact', 'search', 'filter',
    'payment', 'checkout', 'upload', 'download', 'profile', 'dashboard',
    'notify', 'email', 'message', 'chat', 'book', 'schedule', 'calendar',
    'report', 'export', 'import', 'sync', 'share', 'print', 'save', 'delete',
    'create', 'edit', 'update', 'view', 'display', 'show', 'list',
  ];
  const functionalRequirements = sentences
    .filter((s) =>
      functionalKeywords.some((k) => s.toLowerCase().includes(k))
    )
    .slice(0, 6)
    .map((s, i) => ({
      id: `fr-${i + 1}`,
      requirement: s.charAt(0).toUpperCase() + s.slice(1),
      evidence: evidenceQuote(s),
      status: 'confirmed',
    }));

  // --- Non-Functional Requirements (qualities / constraints) ---
  const nfKeywords = [
    'fast', 'quick', 'asap', 'soon', 'secure', 'private', 'responsive',
    'mobile', 'modern', 'professional', 'scalable', 'reliable', 'accessible',
    'performance', 'usability', 'compatible',
  ];
  const nonFunctionalRequirements = sentences
    .filter((s) => nfKeywords.some((k) => s.toLowerCase().includes(k)))
    .slice(0, 5)
    .map((s, i) => ({
      id: `nfr-${i + 1}`,
      requirement: s.charAt(0).toUpperCase() + s.slice(1),
      evidence: evidenceQuote(s),
      status: 'unclear',
    }));

  // --- User Stories ---
  const userStories = [
    {
      id: 'us-1',
      story: 'As a user, I want to submit my requirements so that I can get a structured analysis.',
      evidence: evidenceQuote('request') || 'the user request',
      priority: 'High',
    },
    {
      id: 'us-2',
      story: 'As a stakeholder, I want to review confirmed requirements so that I can approve the scope.',
      evidence: 'confirmed requirements in source text',
      priority: 'Medium',
    },
  ];

  // --- Acceptance Criteria ---
  const acceptanceCriteria = functionalRequirements.map((fr, i) => ({
    id: `ac-${i + 1}`,
    criterion: `The system shall: ${fr.requirement}`,
    evidence: fr.evidence,
    linkedUserStory: 'us-1',
    status: fr.status,
  }));

  // --- MoSCoW Priorities ---
  const moscow = {
    must: functionalRequirements
      .filter((fr) => fr.status === 'confirmed')
      .slice(0, 3)
      .map((fr) => fr.requirement),
    should: nonFunctionalRequirements
      .filter((nfr) => nfr.status === 'unclear')
      .slice(0, 3)
      .map((nfr) => nfr.requirement),
    could: userStories.map((us) => us.story),
    wont: [],
  };

  // --- Risks and Clarifications ---
  const risksAndClarifications = [
    {
      id: 'rc-1',
      type: 'clarification',
      question: 'What is the expected delivery timeline?',
      relatedRequirement: 'Delivery urgency',
      priority: 'High',
      status: 'to-be-confirmed',
    },
    {
      id: 'rc-2',
      type: 'risk',
      risk: 'Vague terms (e.g., "modern", "ASAP") may lead to scope creep.',
      severity: 'Medium',
      status: 'to-be-confirmed',
    },
  ];

  // --- Brief (only confirmed requirements) ---
  const briefSections = [
    {
      id: 's1',
      title: 'Project Overview',
      content: summary,
    },
    {
      id: 's2',
      title: 'Confirmed Scope',
      content:
        functionalRequirements.length > 0
          ? functionalRequirements.map((fr) => `• ${fr.requirement}`).join('\n')
          : 'No confirmed requirements identified. To be confirmed.',
    },
    {
      id: 's3',
      title: 'Deliverables',
      content:
        functionalRequirements.length > 0
          ? functionalRequirements.map((fr) => `• ${fr.requirement}`).join('\n')
          : 'To be confirmed.',
    },
    {
      id: 's4',
      title: 'Constraints & Responsibilities',
      content:
        nonFunctionalRequirements.length > 0
          ? nonFunctionalRequirements.map((nfr) => `• ${nfr.requirement}`).join('\n')
          : 'To be confirmed.',
    },
    {
      id: 's5',
      title: 'Missing Information (To be confirmed)',
      content:
        risksAndClarifications
          .filter((rc) => rc.status === 'to-be-confirmed')
          .map((rc) => `• ${rc.question || rc.risk}`)
          .join('\n') ||
        'No specific missing information identified.',
    },
    {
      id: 's6',
      title: 'Clarification Questions',
      content:
        risksAndClarifications
          .filter((rc) => rc.type === 'clarification')
          .map((rc) => `• ${rc.question}`)
          .join('\n') ||
        'No clarification questions generated.',
    },
  ];

  return {
    id: `analysis-${Date.now()}`,
    request: text,
    summary,
    functionalRequirements,
    nonFunctionalRequirements,
    userStories,
    acceptanceCriteria,
    moscow,
    risksAndClarifications,
    briefSections,
    createdAt: new Date().toISOString(),
    _demo: true, // clearly mark as mock
  };
}

export const PRIORITY_LABELS = {
  must: 'Must have',
  should: 'Should have',
  could: 'Could have',
  wont: "Won't have",
};
