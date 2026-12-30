import { MessageCircle, Phone } from "lucide-react";
import { whatsAppLink } from "@/lib/format";

const link = "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-box px-3 text-sm font-medium transition-colors hover:bg-band";

export const ContactLinks = ({ name, phone }: { name: string; phone: string }) => (
  <>
    {/* A computer cannot make a phone call, so this shows on phones only */}
    <a href={`tel:${phone}`} className={`${link} pointer-fine:hidden`}>
      <Phone aria-hidden className="size-4" /> Call <span className="sr-only">{name}</span>
    </a>
    <a href={whatsAppLink(phone)} target="_blank" rel="noreferrer" className={link}>
      <MessageCircle aria-hidden className="size-4" /> WhatsApp <span className="sr-only">{name}</span>
    </a>
  </>
);
