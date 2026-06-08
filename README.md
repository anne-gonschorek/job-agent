# Job Agent

Built this when I got tired of reformatting my CV from scratch for every application and starting every cover letter at zero.

It uses Claude to handle the repetitive parts: CV tailoring to the job description, first-draft cover letters, interview prep, fit scoring. Track everything in a dashboard. The materials are starting points, not finished copy.

Built with Next.js. Used to apply for jobs. Including the one that led to building this.

**[Live demo](https://job-agent-sooty.vercel.app/profile)**

## What it does

- **Dashboard:** every application, its status, and what you need to do next
- **CV tailoring:** paste a job description, get your CV rewritten to match it
- **Cover letters:** first drafts in seconds, ready for you to shape
- **Interview prep:** likely questions based on the actual role
- **Fit scoring:** honest read on how well your background matches the requirements

## Requirements

- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/) (the thing that makes it smart)

## Setup

```bash
git clone https://github.com/anne-gonschorek/job-agent.git
cd job-agent
npm install
```

Add a `.env.local` file:
```
ANTHROPIC_API_KEY=your_key_here
```

Then:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You're in.

## Deploy

One-click on Vercel. Add your `ANTHROPIC_API_KEY` as an environment variable and it just works.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/anne-gonschorek/job-agent)

## Stack

Next.js · TypeScript · Claude API
