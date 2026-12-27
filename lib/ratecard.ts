export type Pkg = {
  id: string;
  name: string;
  includes: string[];
  priceMin: number; // INR
  priceMax: number;
  timeMin: number;
  timeMax: number;
  timeUnit: "days" | "weeks";
};

export type RateCard = {
  business: string;
  site: string;
  calLink: string;
  packages: Pkg[];
};

export const RATE_CARD_LABEL = "Market-based demo averages, editable";

export const DEFAULT_CARD: RateCard = {
  business: "Dharma Labs",
  site: "dharmalabs.in",
  calLink: "https://cal.com/dharma-teja-vinnakota/discovery-call",
  packages: [
    {
      id: "website",
      name: "Website",
      includes: [
        "Home, about, services, contact",
        "Enquiry and WhatsApp forms",
        "Mobile-first",
        "Brief → design → preview → launch, you approve each step",
      ],
      priceMin: 25000,
      priceMax: 50000,
      timeMin: 1,
      timeMax: 2,
      timeUnit: "weeks",
    },
    {
      id: "assistant",
      name: "AI assistant",
      includes: [
        "Answers customer questions from your own facts",
        "Hands off to you when unsure",
        "Server-side key, rate limits",
      ],
      priceMin: 25000,
      priceMax: 50000,
      timeMin: 1,
      timeMax: 2,
      timeUnit: "weeks",
    },
    {
      id: "automation",
      name: "Automation",
      includes: [
        "One workflow, e.g. enquiry → sheet → reply draft",
        "Drafts only, you approve before anything sends",
      ],
      priceMin: 15000,
      priceMax: 45000,
      timeMin: 3,
      timeMax: 10,
      timeUnit: "days",
    },
  ],
};

/** Unticked ideas offered on the rate card page, by package id. */
export const SUGGESTED_EXTRAS: Record<string, string[]> = {
  website: ["Photo gallery", "Google Maps location", "Basic SEO setup", "Booking link"],
  assistant: ["Collects name and phone number", "Answers in your local language", "Chat history for you to review"],
  automation: ["Daily summary to you", "Follow-up reminders", "Saves leads to a sheet"],
};

export const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const priceText = (p: Pkg) => `${formatINR(p.priceMin)}–${formatINR(p.priceMax)}`;
export const timeText = (p: Pkg) => `${p.timeMin}–${p.timeMax} ${p.timeUnit}`;

/** Packages that cover what the lead asked for. Decided in code, not by the model. */
export const choosePackages = (card: RateCard, need: string[]) =>
  card.packages.filter((p) => need.includes(p.id));
