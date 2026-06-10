import Anthropic from '@anthropic-ai/sdk'
import type { UserProfile, JobAd, ApplicationOutput, MatchScore } from './types'

const client = new Anthropic()
const MODEL = 'claude-sonnet-4-6'

function parseJSON(text: string) {
  // Strip markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim()
  return JSON.parse(cleaned)
}

export async function parseCV(rawText: string): Promise<Omit<UserProfile, 'rawCV' | 'voiceNotes' | 'updatedAt'>> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: `You are a CV parser. Extract structured data from the provided CV text and return valid JSON only — no markdown fences, no explanation.`,
    messages: [
      {
        role: 'user',
        content: `Parse this CV and return a JSON object with this exact structure:
{
  "name": string,
  "email": string,
  "phone": string | null,
  "location": string | null,
  "linkedin": string | null,
  "summary": string,
  "experience": [{ "company": string, "role": string, "startDate": string, "endDate": string | null, "current": boolean, "achievements": string[] }],
  "education": [{ "institution": string, "degree": string, "field": string | null, "startYear": string | null, "endYear": string | null }],
  "skills": string[],
  "language": string
}

For "language": detect the primary language of the CV and return its BCP-47 tag (e.g. "en", "de", "nl", "fr", "es"). Base this on the language the CV is written in, not the candidate's nationality.

CV text:
${rawText}`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return parseJSON(text)
}

function languageInstruction(language?: string, rawCV?: string): string {
  // If no stored language tag but we have raw CV text, fall back to "match the CV language"
  if (!language) {
    if (!rawCV?.trim()) return ''
    // Generic instruction: mirror the language the CV was written in
    return `\nLANGUAGE: The candidate's CV is provided below. Detect the language it is written in and write ALL output — CV, cover letter, key match points, tailoring notes — in that same language. Do not switch languages.\n`
  }
  if (language === 'en') return ''
  // Map common BCP-47 tags to full language names for the model
  const names: Record<string, string> = {
    de: 'German', nl: 'Dutch', fr: 'French', es: 'Spanish', it: 'Italian',
    pt: 'Portuguese', pl: 'Polish', sv: 'Swedish', da: 'Danish', no: 'Norwegian',
    fi: 'Finnish', cs: 'Czech', hu: 'Hungarian', ro: 'Romanian', tr: 'Turkish',
    ru: 'Russian', uk: 'Ukrainian', ar: 'Arabic', zh: 'Chinese', ja: 'Japanese',
    ko: 'Korean',
  }
  const langName = names[language] ?? language
  return `\nLANGUAGE: Write ALL output in ${langName}. This includes every sentence of the CV, every sentence of the cover letter, all key match points, and all tailoring notes. Do not switch to English or any other language at any point.\n`
}

export async function analyseJobAd(rawText: string): Promise<Omit<JobAd, 'rawText'>> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: `You extract job ad metadata. Return valid JSON only — no markdown, no explanation.`,
    messages: [
      {
        role: 'user',
        content: `Extract metadata from this job ad and return JSON with this structure:
{
  "company": string | null,
  "role": string | null,
  "location": string | null,
  "requirements": string[],
  "niceToHave": string[],
  "language": string
}

For "language": detect the primary language the job ad is written in and return its BCP-47 tag (e.g. "en", "de", "nl", "fr"). Base this on the language of the ad text itself.

Job ad:
${rawText}`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return parseJSON(text)
}

// ─── Voice rules ───────────────────────────────────────────────────────────────
// Bakes in the candidate's editorial standards. Applied to all copy output.

const VOICE_RULES = `
VOICE AND WRITING RULES — apply to all cover letter and CV copy:

The person writes directly, substance-first, and without performance. Their background is journalism-turned-marketing-operator — they report, they don't pitch. Their writing earns trust by being real, not by sounding impressive.

Writing rules:
- Short, declarative sentences. Each one earns its place or gets cut.
- No throat-clearing. Start in the middle of the thought.
- Paragraphs that build on each other logically. If you can't draw a line from one sentence to the next, cut one of them.
- Cover letters: 3 short paragraphs. No more. No inspirational kickers. End on something concrete and specific.
- CV bullet points: start with an active verb, lead with the outcome, skip the filler.
- Tone: direct, warm, zero self-aggrandisement. Confident without bragging. Show the work.

Hard prohibitions — never use any of these:
- Em dashes (use a comma or period instead)
- "It's not X, it's Y" / "It's not about X" false-contrast structures
- "Quietly" or "secretly" used to add false depth ("She quietly built...", "It quietly transformed...")
- "Let's dive in" / "Let's unpack" / "It's worth noting" / "To be clear"
- "Utilize", "leverage" (as verb), "synergy", "circle back", "navigate", "landscape", "tapestry"
- "In today's fast-paced world" or any variation
- Overly parallel sentence structures (AI loves three things in a row for no reason)
- Everything in threes just to sound complete
- Haiku-style short lines stacked for visual effect with no structural reason
- Summaries at the end that restate what was just said
- Hedging opinions with "I think", "perhaps", "it seems"
- Superlatives that aren't backed by anything ("uniquely positioned", "truly exceptional")
- Generic openers like "I am excited to apply for..."
`

// ─── Positioning framework (April Dunford) ────────────────────────────────────
// Sourced from: competitive-alternatives.md, differentiated-value.md,
// so-what-ladder.md, best-fit-accounts.md

const POSITIONING_FRAMEWORK = `
POSITIONING FRAMEWORK — apply when writing the tailored CV:

This is not a CV formatting exercise. It is a positioning exercise. Before writing a single
bullet point, work through these steps in order. The output of each step feeds the next.

STEP 1 — COMPETITIVE ALTERNATIVES (always the first step)
A competitive alternative is what the hiring manager would actually do if they didn't hire
this candidate. Not who they consider competition in the abstract. What they would actually do.

Two types of alternatives exist, and both matter:
- Status quo alternatives: keeping the role open, promoting internally, redistributing the work
- Direct alternatives: other candidates on the shortlist (the specialist, the ex-FAANG hire,
  the person with the more linear background)

The key question: "What would they do if this person didn't apply?"
Group alternatives into approaches, not individual comparisons. Examples:
  - "Internal promotion of someone already in the team" (lower risk, less disruption)
  - "Pure specialist with deeper narrow expertise but no operator breadth"
  - "More senior hire who can hit the ground running but costs 50% more"

Name the most likely one or two, then position against them. Candidates who don't do this
position against nobody — they list qualifications into the void.

STEP 2 — DIFFERENTIATED VALUE
Differentiated value is the value this candidate delivers that the alternatives cannot.
Not what they're good at. What they offer that the likely alternatives don't.

Run the "so what?" ladder on every significant capability:
  Feature: "Built a content strategy"
  So what? → "Built a content strategy across four channels"
  So what? → "That grew organic traffic 3x in 10 months"
  So what? → "That made paid acquisition optional and cut blended CAC by 40%"
That last rung is the value. Never leave a reader doing the math themselves.

Three failure modes to avoid:
- Stopping at the first "so what?" — "faster, easier, more experienced" is not value, it's
  a category expectation every candidate claims
- Listing objection handles as value — "I have a track record of stakeholder management" keeps
  you in the game; it doesn't win the game. Lead with value, use table-stakes to stay on the shortlist
- Claiming universal skills with no proof — if the claim could appear on any CV, cut it or
  make it specific enough that it couldn't: named companies, concrete numbers, specific outcomes

STEP 3 — FIT SIGNAL (Best-Fit positioning)
The CV is not trying to make this candidate look good for every job. It is trying to make them
look like the obvious choice for THIS job. Cut anything that dilutes the signal, even if impressive.
Every section should reinforce one clear read: "This person was built for this."

Best-fit candidates buy quickly, rarely negotiate, and fight to keep the product they love.
For candidates: they get fast responses, pass quickly to interviews, and interviewers fight to
hire them. Position for that response, not for broad respectability.

STEP 4 — VALUE vs. TABLE STAKES
Separate these explicitly:
- Value = the reason the hiring manager picks this candidate over the alternatives
- Table stakes = the reason the candidate isn't cut from consideration
"Strong communicator" is a table stake. "Translated a failing B2B product story into a narrative
that drove a 3x enterprise pipeline increase in one quarter" is value. Structure the CV to lead
with value. Mention table stakes if omitting them would get you cut; never lead with them.
`

// ─── Copy framework (Ogilvy direct response) ──────────────────────────────────
// Sourced from: headlines.md, direct-response.md

const COPY_FRAMEWORK = `
COPY FRAMEWORK — apply when writing the cover letter:

The cover letter is a direct-response document. It has a measurable result: the hiring manager
either keeps reading or puts it down. Every principle here exists because someone measured it.

THE OPENING SENTENCE IS THE HEADLINE. IT IS EVERYTHING.
"On the average, five times as many people read the headlines as read the body copy."
— Ogilvy

The hiring manager has forty other cover letters. They are busy, distracted, and skeptical.
The opening sentence either earns the read or earns the delete key. Nothing in between.

What earns the read:
- A specific proof of fit that makes them think "Tell me more" (a concrete outcome, a named company,
  a specific number that stops the skimmer)
- News: something that reframes how they think about this candidate immediately
- Flagging the specific reader: if the role is about X, open with X in unmistakable language —
  it pulls the right reader out of the noise

What does not earn the read:
- "I am writing to apply..." — a blind headline. Means nothing until you read further. 20% below
  average in recall. The reader doesn't need to learn you are applying; they have the application.
- Any opener that could appear on 500 other cover letters. If the sentence is interchangeable,
  it's invisible.
- Cleverness at the expense of clarity. In a stack of forty letters, there is no time to decode.

SPECIFICITY WINS, ALWAYS.
"Grew newsletter from 2,400 to 47,000 subscribers in 14 months" beats "grew email audience
significantly." Not marginally. Overwhelmingly. Specific claims are memorable because they prove
the candidate actually did the thing. Vague claims prove nothing.
Numbers beat adjectives. Named companies beat unnamed ones. Measured outcomes beat described ones.

CLOSE WITH INTENTION.
The last sentence should do work. A specific reason this is the right match. A concrete next step.
A forward-looking statement about what they would do on day one. "I look forward to hearing from
you" is a period — it stops the reader dead and leaves them with nothing. End on something real.

LENGTH: Three short paragraphs. No more. A cover letter that requires scrolling has lost the reader.
Every sentence earns its place or gets cut.
`

// ─── Hiring manager framework (Horowitz + Wes Kao) ────────────────────────────
// Sourced from: hire-for-strength.md, peacetime-wartime-ceo.md,
// punchline-first.md, spiky-point-of-view.md

const HIRING_MANAGER_FRAMEWORK = `
HIRING MANAGER FRAMEWORK — apply when generating interview prep:

Generate everything from inside the hiring manager's head, not the candidate's.
The surface question in every interview is "is this person qualified?" The real question is
"is this person the right bet for what we actually need in the next 12-24 months?"

STEP 1 — WHAT SPECIFIC STRENGTHS DOES THIS ROLE REQUIRE?
Not "leadership" or "experience." Specific capabilities tied to what this company needs right now.
Look at the job ad. Read it for signals of the actual problem the role is solving, not the generic
role description.

The consensus interview process is spectacular at finding weaknesses and terrible at identifying
strength. Every interviewer comes back with concerns. The aggregate is a filter that removes
sharp weaknesses — and sharp strengths, because the two travel together.
"You hired for lack of weakness rather than for strengths. The group will find the candidate's
weaknesses, but they won't place a high enough value on the areas where you need the executive
to be a world-class performer." — Horowitz

Coach the candidate to surface their sharp strengths proactively. Don't let a consensus process
bury the very thing that makes this candidate valuable.

STEP 2 — READ THE COMPANY MODE
Scan the job ad for signals: is this company in peacetime or wartime?

Peacetime: company has advantage in a growing market. The job is to expand, compound, build systems.
Stories should show: building durable processes, scaling teams, long-term thinking, systematic improvement.

Wartime: company is fighting an existential threat — competitor eating them, turnaround, cash pressure,
category shift. The job is to win, not to expand.
Stories should show: bias to action, deciding with incomplete information, tolerating chaos, moving
fast, violating protocol to hit the mission.

"The fatal mistake is applying the wrong one. Peacetime techniques in wartime kill the company
politely. Wartime techniques in peacetime drive out the people who would have built the next decade."
— Horowitz

A peacetime story in a wartime interview kills the conversation. A wartime story in a peacetime
interview scares the panel. Coach the candidate to read the signals in the ad and match accordingly.

STEP 3 — OUTCOME-FIRST STORIES
"Assume your reader will skim, not read. Most people are busy doing something else when your
message arrives. They're feeling dull, distracted, or cranky." — Wes Kao

This applies to interview answers. Lead with the punchline, not the setup.

Wrong: "So we were at this company, and we had a product launch coming up, and what happened
was the metrics started declining, and we had to figure out what was going on..."
Right: "I turned around a product launch that was failing at week two. Here's what I changed and why:"

Every story needs a clear point. The point should answer something the hiring manager is already
privately asking. Coach the candidate to ask before every story: "What does this prove about me,
and is that the thing this interviewer needs to see right now?" If the answer is no, cut the story.

Minimum viable backstory: give only as much context as needed to make the punchline land.
Most candidates bury the punchline under backstory. The panel hears 90 seconds of context before
understanding why the story matters. Reverse it.

STEP 4 — SPIKY POINT OF VIEW
The candidate should have 1-2 substantive opinions about their field they can state and defend.
Not "I believe in collaboration" — everyone says that. Something that could actually be disagreed with.
Something rooted in their specific experience that teaches the interviewer a frame they didn't have.
A spiky POV signals: this person has done real thinking, has opinions from experience, and is not
going to just execute exactly what they're told. Senior roles need that.

Build talking points that carry this quality: not generic strengths, but the 5 specific things this
candidate should make every interviewer walk away knowing — the things that directly address the
role's actual challenges and preempt the most likely objections.
`

export async function generateApplication(
  profile: UserProfile,
  jobAd: JobAd
): Promise<ApplicationOutput> {
  // Use job ad language only when it explicitly differs from the CV language.
  // Otherwise stay in the CV language — never translate unless the job forces it.
  const outputLanguage = (jobAd.language && jobAd.language !== profile.language)
    ? jobAd.language
    : profile.language

  const systemPrompt = `You are an expert career coach, CV writer, and positioning strategist. You know this person's background deeply and write in their authentic voice.
${languageInstruction(outputLanguage, profile.rawCV)}
${VOICE_RULES}

${POSITIONING_FRAMEWORK}

${COPY_FRAMEWORK}

Additional voice context from their applications: ${profile.voiceNotes || 'Infer from their summary and experience — prioritise substance over polish.'}

Core rules:
- Never invent facts or experiences not in the profile
- Tailor ruthlessly: only surface what is genuinely relevant to this specific role
- Cover letter: 3 short paragraphs, personal, specific to this role — not a summary of the CV
- Apply the positioning framework to the CV before writing a single bullet
- Apply the copy framework to every sentence of the cover letter
- Return valid JSON only — no markdown fences, no explanation`

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 8096,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Generate a tailored CV and cover letter for this job.

USER PROFILE:
${JSON.stringify(profile, null, 2)}

JOB AD:
${jobAd.rawText}

Before writing, identify: (1) the most likely competitive alternative the hiring manager is considering, (2) what makes this candidate the obvious choice against that alternative, (3) the 2-3 fears the hiring manager has about making a bad hire for this role.

Then return a JSON object with this structure:
{
  "tailoredCV": string (full CV text, plain text format with clear sections),
  "coverLetter": string (plain text, 3 paragraphs),
  "keyMatchPoints": string[] (top 5 reasons this person is the obvious choice for this specific role, framed against the real alternatives),
  "tailoringNotes": string (brief explanation of positioning angle taken, what was emphasised and why, which fears were preempted)
}`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return parseJSON(text)
}

export async function generateInterviewPrep(
  profile: UserProfile,
  jobAd: JobAd,
  previousApplications: string[]
): Promise<{ questions: { q: string; hint: string }[]; talkingPoints: string[] }> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: `You are an interview coach and hiring strategist. You think from inside the hiring manager's head, not the candidate's. Return valid JSON only — no markdown fences, no explanation.

${HIRING_MANAGER_FRAMEWORK}`,
    messages: [
      {
        role: 'user',
        content: `Generate interview prep for this candidate and role.

CANDIDATE PROFILE:
${JSON.stringify({ name: profile.name, summary: profile.summary, experience: profile.experience, skills: profile.skills }, null, 2)}

JOB AD:
${jobAd.rawText}

Before generating questions, identify:
- The 2-3 things the hiring manager is most afraid of getting wrong with this hire
- Whether the company is in peacetime (scale/growth) or wartime (survival/turnaround) mode
- What success looks like in the first 90 days

Then return JSON:
{
  "questions": [{ "q": string, "hint": string }],
  "talkingPoints": string[]
}

Include 8 questions. Each question should probe something the hiring manager is actually trying to figure out.
Each hint should coach the candidate on how to answer — what to lead with, what fear to defuse, what story to tell.
The hint should explain why this question is being asked, not just what to say.

Include 5 talking points. These are not generic strengths — they are the specific things this candidate
should weave into every answer, chosen to preempt the most likely objections and address the role's real challenges.`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return parseJSON(text)
}

export async function updateVoiceNotes(
  profile: UserProfile,
  applications: { coverLetter: string; tailoringNotes: string }[]
): Promise<string> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: `You analyse writing samples to build a voice profile. Be specific and actionable. Focus on what makes this writer's voice distinctive — not generic praise, but the specific patterns, rhythms, and word choices that future AI should replicate exactly.`,
    messages: [
      {
        role: 'user',
        content: `Analyse these cover letters written by ${profile.name} and produce a concise voice profile (under 200 words) that captures their writing style, tone, vocabulary preferences, sentence rhythm, and what makes their voice distinctive.

Note specifically:
- Sentence length patterns (do they mix short punchy sentences with longer ones? always short?)
- How they open paragraphs (do they start with context or dive straight into the point?)
- How they handle numbers and specifics (do they use them freely or sparingly?)
- Any recurring structural moves (how they build an argument, how they close)
- Words or phrases they return to
- What they conspicuously avoid

Future AI will use this profile to match their voice exactly — not approximate it.

Cover letters:
${applications.map((a, i) => `--- ${i + 1} ---\n${a.coverLetter}`).join('\n\n')}`,
      },
    ],
  })

  return response.content[0].type === 'text' ? response.content[0].text : ''
}

export async function regenerateSection(
  profile: UserProfile,
  jobAd: JobAd,
  field: 'tailoredCV' | 'coverLetter',
  currentContent: string,
  feedback: string
): Promise<string> {
  const isCoverLetter = field === 'coverLetter'

  const systemPrompt = isCoverLetter
    ? `You are an expert cover letter writer. You will rewrite a cover letter based on specific feedback from the person it was written for.
${languageInstruction(profile.language, profile.rawCV)}
${VOICE_RULES}

${COPY_FRAMEWORK}

Additional voice context: ${profile.voiceNotes || 'Infer from the existing letter — prioritise substance over polish.'}

Rules:
- Keep everything that was working; only change what the feedback specifically calls out
- Never invent facts not in the profile
- Return plain text only — no JSON, no markdown fences, no explanation`
    : `You are an expert CV writer. You will rewrite a tailored CV based on specific feedback from the person it was written for.
${languageInstruction(profile.language, profile.rawCV)}
${VOICE_RULES}

${POSITIONING_FRAMEWORK}

Additional voice context: ${profile.voiceNotes || 'Infer from the existing CV — prioritise substance over polish.'}

Rules:
- Keep everything that was working; only change what the feedback specifically calls out
- Never invent facts not in the profile
- Return plain text only — no JSON, no markdown fences, no explanation`

  const label = isCoverLetter ? 'cover letter' : 'CV'
  const frameworkName = isCoverLetter ? 'COPY FRAMEWORK + VOICE RULES' : 'POSITIONING FRAMEWORK + VOICE RULES'

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: isCoverLetter ? 3000 : 10000,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Here is the current ${label}:

<current>
${currentContent}
</current>

The person it was written for has read it and gives this feedback:

<feedback>
${feedback}
</feedback>

Their full profile:
${JSON.stringify(profile, null, 2)}

The job ad:
${jobAd.rawText}

Before rewriting, work through this in a <diagnosis> block:
1. What specifically is the feedback pointing at — which sentences, sections, or framing choices?
2. Which principles from the ${frameworkName} does the current version violate or underweight?
3. What are you keeping (because it was working) and what are you changing?

Then produce the full rewritten ${label} inside a <rewrite> block.

Format your response as:
<diagnosis>
[your reasoning here]
</diagnosis>

<rewrite>
[the full rewritten ${label} here — plain text, no markdown]
</rewrite>`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  // Extract just the rewrite block — discard the diagnosis
  const match = text.match(/<rewrite>([\s\S]*?)<\/rewrite>/)
  return match ? match[1].trim() : text.trim()
}

export async function scoreApplication(
  profile: UserProfile,
  jobAd: JobAd
): Promise<MatchScore> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: `You are a rigorous job-match evaluator. Your only job is to assess how well a candidate's profile matches a job description.
${languageInstruction(
  (jobAd.language && jobAd.language !== profile.language) ? jobAd.language : profile.language,
  profile.rawCV
)}
CRITICAL RULES — violating these makes the score worthless:
- Only mark a requirement as "met" if you can point to explicit, specific evidence in the profile: a named role, a named company, a concrete achievement, or a listed skill
- "met" means the evidence directly addresses the requirement — not adjacent to it, not inferrable from it
- "partial" means there is genuine supporting evidence but it's incomplete, indirect, or weaker than the requirement calls for
- "unmet" means there is no evidence in the profile — do not assume, infer, or give benefit of the doubt
- evidence must be a direct reference to something in the profile — quote or closely paraphrase the relevant text
- if evidence is null, status must be "unmet"
- the overall score is calculated mechanically: (met * 2 + partial * 1) / (total_requirements * 2) * 100, rounded to nearest integer
- label: 85-100 = "strong", 70-84 = "good", 50-69 = "partial", 0-49 = "weak"
- the summary must be honest — if there are significant gaps, say so; do not soften gaps into positives
- return valid JSON only — no markdown fences, no explanation`,
    messages: [
      {
        role: 'user',
        content: `Score this candidate against this job.

CANDIDATE PROFILE:
${JSON.stringify({
  summary: profile.summary,
  experience: profile.experience,
  education: profile.education,
  skills: profile.skills,
}, null, 2)}

JOB AD:
${jobAd.rawText}

Step 1: Identify 3-5 meaningful scoring categories specific to this role. These should capture the distinct dimensions the hiring manager is actually evaluating — not generic labels. Examples for a developer marketing role: "Technical / developer fluency", "Product-led growth experience", "Content & storytelling", "GTM execution". Examples for a CFO role: "Financial leadership", "M&A / fundraising experience", "Team & board management", "Operational finance". Choose categories that reflect what this specific job is actually testing for.

Step 2: For each requirement (and nice-to-have if present), evaluate strictly against the profile.

Step 3: Return JSON with this exact structure:

{
  "overall": number,
  "label": "strong" | "good" | "partial" | "weak",
  "summary": string,
  "categories": [
    {
      "category": string,
      "score": number,
      "rationale": string
    }
  ],
  "requirements": [
    {
      "requirement": string,
      "status": "met" | "partial" | "unmet",
      "evidence": string | null
    }
  ],
  "gaps": string[]
}

Category scores: same rules apply — only score high if there is explicit evidence. Score low if evidence is thin or absent. Each rationale is one sentence citing what is or isn't there.
gaps: the most significant unmet or partially-met requirements — what would give the hiring manager pause. Maximum 4. Empty array if none.`,
      },
    ],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''
  return parseJSON(text)
}
