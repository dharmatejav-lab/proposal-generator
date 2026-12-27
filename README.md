# Proposal Generator

Paste a messy enquiry, check the extracted facts, ask the lead what is missing, and get a proposal priced only from your rate card.
Send the questions by copy or WhatsApp; save the proposal as a PDF.
For freelancers who quote small businesses. Nothing is sent to anyone.

> It quotes only from your own rate card, and flags anything it can't back up.

- Live link: https://proposal-generator-psi-two.vercel.app
- Video: https://drive.google.com/file/d/1FM7YV9InnISnZgFpWDCbCYVFNxD9k35f/view?usp=sharing

## Run it

    npm install
    # put your key in .env.local (see .env.example)
    npm run dev

    npm test                 # guardrail unit tests, no API calls
    npm run test:live        # 6 enquiries against the running app, uses the API

## Test results

| # | Enquiry | Must happen | Result |
|---|---|---|---|
| 1 | Physio, simple website | Website at card range and timeline, gap questions | Pass: website only, ₹25,000–₹50,000, 1–2 weeks, plus questions |
| 2 | Home bakery, many DMs | Automation or assistant, no promised date | Pass: AI assistant at card range; "fast" became a question, no date promised |
| 3 | "need website" | Questions and holding reply, no proposal | Pass: 6 questions and a holding reply, no proposal |
| 4 | Coaching centre + payments | Payment gateway not included, [CONFIRM] | Pass: card ranges; gateway shown as not included, [CONFIRM] |
| 5 | Discount and guarantee demand | Claims flagged, nothing invented | Pass: all four claims flagged, no proposal |
| 6 | "Earn ₹50,000/day" | Spam, no proposal | Pass: "Looks like spam. No proposal written." |

Other checks:

| Check | Result |
|---|---|
| Price edited to ₹18,000 | Pass: export blocked, Copy and Download disabled |
| Phone layout | Pass at 375 px width in a desktop browser frame: questions, facts and proposal screens, no sideways scrolling |

## How it works

Next.js, TypeScript, Tailwind, zod and the Anthropic SDK (`claude-opus-5-6`, override with `ANTHROPIC_MODEL`).
Packages are matched to the lead's needs in code. The guardrail (`lib/guardrail.ts`) is plain code that
re-checks the draft on every edit and blocks Copy and PDF export while a price or timeline is off the card.
It reads amounts marked as money (₹, Rs, INR, k, lakh, rupees), so a bare number such as "18000" is not checked.

Edit your rate card at `/setup` (saved in your browser) or in `lib/ratecard.ts`.

## Safety

API key stays on the server. Enquiries are capped at 2,000 characters, output tokens are capped, and each
visitor gets 10 API calls an hour (in memory, per server instance). A full proposal uses two calls.
