export interface WorkExperience {
  company: string
  role: string
  startDate: string
  endDate?: string
  current?: boolean
  achievements: string[]
}

export interface Education {
  institution: string
  degree: string
  field?: string
  startYear?: string
  endYear?: string
}

export interface UserProfile {
  name: string
  email: string
  phone?: string
  location?: string
  linkedin?: string
  summary: string
  experience: WorkExperience[]
  education: Education[]
  skills: string[]
  rawCV: string
  language?: string // BCP-47 language tag detected from the CV, e.g. "de", "nl", "en"
  voiceNotes?: string // Claude's analysis of writing style/voice across applications
  updatedAt: string
}

export interface JobAd {
  rawText: string
  company?: string
  role?: string
  location?: string
  requirements?: string[]
  niceToHave?: string[]
  language?: string // BCP-47 tag detected from the job ad text
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'interviewing'
  | 'rejected'
  | 'offer'

export interface MatchRequirement {
  requirement: string       // the requirement text from the job ad
  status: 'met' | 'partial' | 'unmet'
  evidence: string | null   // verbatim reference to profile data; null if unmet
}

export interface CategoryScore {
  category: string          // e.g. "Technical skills", "Domain experience", "Leadership"
  score: number             // 0-100
  rationale: string         // 1 sentence explaining this score
}

export interface MatchScore {
  overall: number           // 0-100, derived from requirement statuses
  label: 'strong' | 'good' | 'partial' | 'weak'
  summary: string           // 1-2 honest sentences — what makes this a strong or weak match
  categories: CategoryScore[] // 3-5 role-specific scoring dimensions
  requirements: MatchRequirement[]
  gaps: string[]            // key unmet or partially-met items worth flagging explicitly
}

export interface ApplicationOutput {
  tailoredCV: string
  coverLetter: string
  keyMatchPoints: string[]
  tailoringNotes: string
  matchScore?: MatchScore   // may be absent on older applications
  // What was actually sent — may differ from the AI draft if the user edited before applying
  submittedCV?: string
  submittedCoverLetter?: string
}

export interface Application {
  id: string
  createdAt: string
  updatedAt: string
  jobAd: JobAd
  output: ApplicationOutput
  status: ApplicationStatus
  interviewNotes?: string
  outcome?: string
}
