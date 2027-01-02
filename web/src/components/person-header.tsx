import { MessageCircle, Phone } from "lucide-react";
import { formatPhone, whatsAppLink } from "@/lib/format";
import { Avatar } from "./avatar";

type Props = { name: string; phone: string; note?: React.ReactNode; children?: React.ReactNode };

// Who this page is about, and how to reach them. The same on an enquiry and on a customer.
export const PersonHeader = ({ name, phone, note, children }: Props) => (
  <header className="mb-5 flex flex-wrap items-center justify-between gap-5 rounded-box bg-white p-5 shadow-card">
    <div className="flex min-w-0 items-center gap-4">
      <Avatar name={name} size="size-14 text-lg sm:size-16 sm:text-xl" />
      <div className="min-w-0">
        <h1 className="text-2xl leading-tight text-balance sm:text-3xl">{name}</h1>
        <p className="mt-1.5 text-lg text-muted">{formatPhone(phone)}</p>
        {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
      </div>
    </div>
    <div className="flex flex-wrap gap-2">
      {/* A computer cannot make a phone call, so this shows on phones only */}
      <a
        href={`tel:${phone}`}
        className="flex min-h-11 items-center gap-2 rounded-box bg-ink px-5 text-sm font-medium text-white pointer-fine:hidden"
      >
        <Phone aria-hidden className="size-4" /> Call
      </a>
      <a
        href={whatsAppLink(phone)}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-11 items-center gap-2 rounded-box border border-field/60 bg-white px-5 text-sm font-medium hover:border-ink"
      >
        <MessageCircle aria-hidden className="size-4" /> WhatsApp
      </a>
      {children}
    </div>
  </header>
);
