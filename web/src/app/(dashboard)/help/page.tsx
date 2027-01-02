"use client";

import { CircleHelp, FileText, Inbox, MessageCircle, Phone, ThumbsUp, TicketCheck, type LucideIcon } from "lucide-react";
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
    text: "Press Make quote. Start with a package, or choose the cities and the days. Then choose the hotels and the car. The price is worked out for you.",
  },
  { icon: MessageCircle, title: "Send it on WhatsApp", text: "Read the PDF first. Then press Send on WhatsApp." },
  { icon: ThumbsUp, title: "Tell us the answer", text: "Open the quote and press Yes, Wants changes, or No." },
  {
    icon: TicketCheck,
    title: "Book the trip",
    text: "Write down the payment and send the confirmation. Ask each hotel, then send its voucher. The booking tells you what comes next.",
  },
];

const questions: { question: string; answer: string }[] = [
  {
    question: "I pressed the wrong button. What now?",
    answer:
      "Look at the bottom of the screen and press Undo. If the message is gone, open the enquiry and change it there. Nothing breaks.",
  },
  {
    question: "Where do I find a customer?",
    answer: "Type the name, the phone number or the booking number in the search box at the top. Press Enter to open the first one.",
  },
  {
    question: "Who gets a new enquiry?",
    answer:
      "An admin gives it to one person. Then it has a New for you mark on that person's screen. An enquiry you add yourself stays with you.",
  },
  {
    question: "My colleague is on leave. Can I see their customers?",
    answer: "Yes. On Enquiries, Quotes or Bookings, change My enquiries to Everybody's. An admin can also give the customer to you.",
  },
  {
    question: "I sent a quote, and the customer wants something else.",
    answer: "Open the quote and press Wants changes. We keep the old quote and make a copy for you to change.",
  },
  {
    question: "It is a big group. How do I book different rooms?",
    answer:
      "Choose the hotel and the first room type, then press Another room type or hotel. The quote counts the beds and tells you when somebody has no bed.",
  },
  {
    question: "They stay two nights in one city, but in two hotels.",
    answer: "In Hotels and rooms, press Change hotel after 1 night. Each hotel gets its own voucher later.",
  },
  {
    question: "How does the driver get the trip plan?",
    answer:
      "Open the booking and press Add the driver. Then the WhatsApp message is ready: the pickup, the hotels and every day. If the trip changes later, the booking asks you to send it again.",
  },
  {
    question: "What is a package?",
    answer:
      "A whole trip that we sold before: the cities and the plan of every day. Choose one at the top of a new quote, then change what this customer wants. An admin can save any quote as a package.",
  },
  {
    question: "Can I give a discount?",
    answer: "Yes, in the Price part of the quote. You see how much you can give. For more, ask your admin.",
  },
  {
    question: "How do I make ₹46,137 a clean price?",
    answer: "In the Price part of the quote, tap a price like ₹49,000 under Round up the price. A discount comes off that price.",
  },
  {
    question: "The hotel is full. What now?",
    answer: "Open the booking and press It is full, choose another hotel. The voucher and the confirmation change by themselves.",
  },
  {
    question: "A booked customer wants another date or city.",
    answer:
      "Open the booking and press Change the trip. Send the new quote. When they say yes, the booking keeps its number and its payments.",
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
      <PageHeader title="How it works" description="Six steps, from the first call to a booked trip.">
        <ButtonLink href="/home" variant="primary">
          Go to Home
        </ButtonLink>
      </PageHeader>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
