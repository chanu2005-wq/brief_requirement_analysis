import mongoose from 'mongoose'

const requirementItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    requirement: { type: String, trim: true },
    story: { type: String, trim: true },
    criterion: { type: String, trim: true },
    description: { type: String, trim: true },
    category: { type: String, trim: true },
    evidence: { type: String, trim: true },
    status: { type: String, trim: true },
    priority: { type: String, trim: true },
    severity: { type: String, trim: true },
    linkedUserStory: { type: String, trim: true },
    type: { type: String, trim: true },
    question: { type: String, trim: true },
    risk: { type: String, trim: true },
    relatedRequirement: { type: String, trim: true },
    relatedRequirementIds: [{ type: String, trim: true }],
    given: { type: String, trim: true },
    when: { type: String, trim: true },
    then: { type: String, trim: true },
    verificationStatus: { type: String, trim: true },
    impact: { type: String, trim: true },
    likelihood: { type: String, trim: true },
    reason: { type: String, trim: true },
    checked: { type: Boolean, default: false },
  },
  { _id: false }
)

const moscowItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    requirementId: { type: String, trim: true },
    requirement: { type: String, trim: true },
    category: { type: String, trim: true },
    reason: { type: String, trim: true },
  },
  { _id: false }
)

const moscowSchema = new mongoose.Schema(
  {
    must: [moscowItemSchema],
    should: [moscowItemSchema],
    could: [moscowItemSchema],
    wont: [moscowItemSchema],
  },
  { _id: false }
)

const briefSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    title: { type: String, trim: true },
    content: { type: String, trim: true },
  },
  { _id: false }
)

const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    question: { type: String, trim: true },
    priority: { type: String, trim: true },
    relatedRequirement: { type: String, trim: true },
    sourceItemId: { type: String, trim: true },
    sourceType: { type: String, trim: true },
    evidence: { type: String, trim: true },
    why: { type: String, trim: true },
  },
  { _id: false }
)

const confirmedScopeItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    text: { type: String, trim: true },
    evidence: { type: String, trim: true },
  },
  { _id: false }
)

const deliverableSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    text: { type: String, trim: true },
    checked: { type: Boolean, default: false },
  },
  { _id: false }
)

const missingInfoItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true },
    text: { type: String, trim: true },
  },
  { _id: false }
)

const briefEditorSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    overview: { type: String, trim: true },
    confirmedScope: [confirmedScopeItemSchema],
    deliverables: [deliverableSchema],
    constraints: { type: String, trim: true },
    missingInfo: [missingInfoItemSchema],
    questions: [questionSchema],
  },
  { _id: false }
)

const analysisSchema = new mongoose.Schema(
  {
    id: { type: String, trim: true },
    request: {
      type: String,
      required: [true, 'Project request is required'],
      trim: true,
      minlength: [20, 'Project request must be at least 20 characters'],
      maxlength: [5000, 'Project request must not exceed 5000 characters'],
    },
    summary: { type: String, trim: true },
    functionalRequirements: [requirementItemSchema],
    nonFunctionalRequirements: [requirementItemSchema],
    userStories: [requirementItemSchema],
    acceptanceCriteria: [requirementItemSchema],
    moscow: moscowSchema,
    risksAndClarifications: [requirementItemSchema],
    briefSections: [briefSectionSchema],
    questions: [questionSchema],
    questionsInitialized: { type: Boolean, default: false },
    briefEditor: briefEditorSchema,
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    _demo: { type: Boolean, default: false },
  },
  { timestamps: true }
)

analysisSchema.index({ createdAt: -1 })
analysisSchema.index({ request: 'text' })

export default mongoose.model('Analysis', analysisSchema)
