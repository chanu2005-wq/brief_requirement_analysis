/**
 * BriefReady demo data.
 *
 * These results are illustrative demo data, NOT live AI analysis.
 * They represent a deterministic mock output for the sample request so the
 * full frontend flow can be demonstrated without an API key.
 */

export const DEMO_REQUEST =
  "Hey, I need a modern website for my business as soon as possible. It should look professional and have a contact form. Let me know when it's ready.";

export const DEMO_CONFIRMED = [
  {
    id: 'c1',
    requirement: 'Business website',
    evidence: 'website for my business',
  },
  {
    id: 'c2',
    requirement: 'Contact form',
    evidence: 'have a contact form.',
  },
];

export const DEMO_UNCLEAR = [
  {
    id: 'u1',
    requirement: 'Modern design',
    evidence: 'modern website',
  },
  {
    id: 'u2',
    requirement: 'Professional appearance',
    evidence: 'look professional',
  },
  {
    id: 'u3',
    requirement: 'Delivery urgency',
    evidence: 'as soon as possible',
  },
];

export const DEMO_MISSING = [
  'Number of pages',
  'Website content and assets',
  'Target audience',
  'Specific delivery date',
];

export const DEMO_QUESTIONS = [
  {
    id: 'q1',
    question: 'How many pages should the website include?',
    priority: 'High',
    relatedRequirement: 'Number of pages',
  },
  {
    id: 'q2',
    question: 'What is your expected delivery date?',
    priority: 'High',
    relatedRequirement: 'Specific delivery date',
  },
  {
    id: 'q3',
    question: 'Do you have preferred design references or brand guidelines?',
    priority: 'Medium',
    relatedRequirement: 'Modern design / Professional appearance',
  },
];

export const DEMO_BRIEF_SECTIONS = [
  {
    id: 's1',
    title: 'Project Overview',
    content:
      'A modern, professional business website with a contact form. Delivery timeline and scope details are to be confirmed.',
  },
  {
    id: 's2',
    title: 'Confirmed Scope',
    content: 'Business website • Contact form',
  },
  {
    id: 's3',
    title: 'Deliverables',
    content: 'Website content and assets • Target audience definition',
  },
  {
    id: 's4',
    title: 'Constraints & Responsibilities',
    content: 'Modern and professional design • Delivery date to be confirmed',
  },
  {
    id: 's5',
    title: 'Missing Information (To be confirmed)',
    content: 'Number of pages • Specific delivery date • Target audience',
  },
  {
    id: 's6',
    title: 'Clarification Questions',
    content: DEMO_QUESTIONS.map((q) => q.question).join('\n'),
  },
];

export const PRIORITY_COLORS = {
  High: 'missing',
  Medium: 'unclear',
  Low: 'confirmed',
};
