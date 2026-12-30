"use client";

import { CircleHelp, FileText, Inbox, MessageCircle, Phone, ThumbsUp, type LucideIcon } from "lucide-react";
import { ButtonLink } from "@/components/button";
import { PageHeader } from "@/components/list";
import { Panel } from "@/components/panel";

const steps: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Inbox,
    title: "Someone asks for a trip",
    text: "Press Add enquiry. Write the name and phone number, then press Save. The rest can wait.",
  },
  {
    icon: Phone,
    title: "Call them",
    text: "Open the enquiry and call. Then press We talked, or No answer. The name shows on Home when it is time to call again.",
  },
  {
    icon: FileText,
    title: "Make a quote",
    text: "Press Make quote. Choose the cities, the days, the hotels and the car. The price is worked out for you.",
  },
  { icon: MessageCircle, title: "Send it on WhatsApp", text: "Read the PDF first. Then press Send on WhatsApp." },
  { icon: ThumbsUp, title: "Tell us the answer", text: "Open the quote and press Yes, Wants changes, or No. That is all." },
];

const questions: { question: string; answer: string }[] = [
  {
    question: "I pressed the wrong button. What now?",
    answer:
      "Look at the bottom of the screen and press Undo. If the message is gone, open the enquiry and change it there. Nothing breaks.",
  },
  { question: "Where do I find a customer?", answer: "Type the name or phone number in the search box at the top." },
  {
    question: "I sent a quote, and the customer wants something else.",
    answer: "Open the quote and press Wants changes. We keep the old quote and make a copy for you to change.",
  },
  {
    question: "Can I give a discount?",
    answer: "Yes, in the Price part of the quote. You see how much you can give. For more, ask your admin.",
  },
  { question: "What does the orange card mean?", answer: "It always shows what to do now. If you are not sure, look for the orange card." },
  {
    question: "I cannot find the right hotel or room.",
    answer: "It may have no price for those dates. Choose another hotel, or ask your admin to add the price.",
  },
];

export default function HelpPage() {
  return (
    <>
      <PageHeader title="How it works" description="Five steps, from the first call to a booked trip.">
        <ButtonLink href="/home" variant="primary">
          Go to Home
        </ButtonLink>
      </PageHeader>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="rounded-box bg-white p-6 shadow-card">
            <span className="flex items-center justify-between">
              <span className="text-4xl leading-none font-semibold text-primary">{i + 1}</span>
              <Icon aria-hidden className="size-8" strokeWidth={1.4} />
            </span>
            <h2 className="mt-8 text-xl leading-tight font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-ink/75">{text}</p>
          </li>
        ))}
      </ol>
      <Panel title="Questions" icon={CircleHelp} className="mt-5">
        <dl className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
          {questions.map(({ question, answer }) => (
            <div key={question}>
              <dt className="font-semibold">{question}</dt>
              <dd className="mt-1 text-ink/80">{answer}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
