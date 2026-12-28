import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/app/components/CopyButton";
import { Nav } from "@/app/components/Nav";

export const metadata: Metadata = { title: "How to use · Proposal Generator" };

const SAMPLE =
  "Hi, I run Green Leaf Physio in Indiranagar. We only have an Instagram page. I want a simple website where people can see our services and WhatsApp us.";

const STEPS = [
  ["Type or paste the message", "Copy what your customer sent you on WhatsApp or email and paste it in the first box, or type it yourself. Then press Read enquiry."],
  ["Check the details", "See what was picked up and correct anything wrong. An empty box marked [CONFIRM] means the message did not say."],
  ["Ask or write", "Not enough to go on? Use Reply with questions. Ready? Press Write proposal."],
  ["Send it yourself", "Read the draft and change what you like. Then press Copy text or Download PDF, and send it to your customer."],
];

const QUESTIONS = [
  ["Why can’t I copy or download?", "Something is marked red: a price or time that is not on your rate card, or a date that has passed. Press Show in draft under it, fix those words, and the buttons work again."],
  ["How do I save a PDF?", "Press Download PDF. In the window that opens, choose Save as PDF. On a phone you may need the Share button in the preview."],
  ["It says I have used all my runs.", "Reading a message and writing a proposal each count as one run. You get 10 an hour, about 5 proposals. Try again later."],
  ["Does it send anything to my customer?", "No. Nothing is sent until you send it."],
];

export default function Help() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-5 sm:px-6">
      <Nav href="/" label="← Back" />

      <header className="space-y-2 pt-1">
        <p className="label">Help</p>
        <h1 className="font-serif text-4xl">How to <em className="text-accent">use it</em></h1>
        <p className="text-muted">Paste a customer&apos;s message and get a proposal with your prices. Nothing is sent for you.</p>
      </header>

      <section className="card">
        <h2 className="title">Set up once</h2>
        <p>
          Open <Link href="/setup" className="link">Rate card</Link>, put in your business name, booking link and prices, and press Save.
          It is saved only in this browser, so do it again on another phone or computer.
        </p>
      </section>

      <section className="card">
        <h2 className="title">Four steps</h2>
        <ol className="space-y-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="font-serif text-2xl leading-none text-accent">{i + 1}</span>
              <p><strong>{title}.</strong> {text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2 className="title">What the colours mean</h2>
        <p className="box box-red">Red: fix this first. Copy and Download stay off until you do.</p>
        <p className="box box-amber">Amber: have a look. You can still send it. [CONFIRM] means you need to fill that in.</p>
        <p className="box box-green">Green: prices and times match your rate card.</p>
      </section>

      <section className="card">
        <h2 className="title">Try it with this message</h2>
        <p className="box">{SAMPLE}</p>
        <div className="flex flex-wrap items-center gap-3">
          <CopyButton text={SAMPLE} />
          <Link href="/" className="btn-quiet flex items-center">Go and paste it →</Link>
        </div>
      </section>

      <section className="card">
        <h2 className="title">Common questions</h2>
        {QUESTIONS.map(([q, a]) => (
          <details key={q} className="box">
            <summary className="min-h-9 cursor-pointer font-medium">{q}</summary>
            <p className="pt-2">{a}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
