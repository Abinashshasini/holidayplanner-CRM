import { Font, StyleSheet } from "@react-pdf/renderer";
import { plural, whatsAppLink } from "@/lib/format";
import type { Quote } from "@/lib/types";

// The look of the quote PDF. This is not a web page: the PDF library has its own <View> and
// <Text>, it does not know Tailwind, and it decides where each new page starts.

export const color = {
  ink: "#1b1a17",
  muted: "#5f5b53",
  line: "#e4ded4",
  paper: "#f6f3ee",
  orange: "#bb5b1b", // buttons and links
  gold: "#f2b872", // orange on black
  onInk: "#d5cfc4", // small text on black
  leaf: "#1f6b4a", // confirmed, paid
  leafSoft: "#e1f1e8",
};

Font.register({
  family: "Overused",
  fonts: [400, 600, 700].map((weight) => ({ src: `/quote/OverusedGrotesk-${weight}.ttf`, fontWeight: weight })),
});
Font.registerHyphenationCallback((word) => [word]); // never split a word over two lines

export const s = StyleSheet.create({
  page: {
    fontFamily: "Overused",
    fontSize: 10,
    lineHeight: 1.5,
    letterSpacing: 0.15, // the spaces in this font are narrow: without it "1 room" reads as "1room"
    color: color.ink,
    paddingTop: 46,
    paddingBottom: 66,
    paddingHorizontal: 44,
  },
  h2: { fontSize: 20, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.3, marginBottom: 12 },
  h3: { fontSize: 12.5, fontWeight: 700, lineHeight: 1.3 },
  strong: { fontWeight: 600 },
  small: { fontSize: 9, color: color.muted },
  row: { flexDirection: "row" },
  box: { backgroundColor: color.paper, borderRadius: 10, padding: 18 },
});

// One point on each line, as an admin writes it in Settings
export const toLines = (text = "") =>
  text
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

// "Bank: IndusInd Bank" becomes ["Bank", "IndusInd Bank"]. A normal sentence stays whole.
export function splitLabel(text: string): [label: string, value: string] | null {
  const match = text.match(/^([^:]{1,40}):\s+(.+)$/);
  return match && [match[1], match[2]];
}

// "Puri, Konark and Bhubaneswar"
export function joinNames(names: string[]) {
  const unique = [...new Set(names)];
  const last = unique.pop() ?? "";
  return unique.length > 0 ? `${unique.join(", ")} and ${last}` : last;
}

// "2 adults and 1 child"
export const people = (adults: number, children: number) =>
  children === 0 ? plural(adults, "adult") : `${plural(adults, "adult")} and ${children === 1 ? "1 child" : `${children} children`}`;

// Opens WhatsApp with the message already written: "Hello, I want to book option 1 of quote HP-0052."
export const bookingLink = (quote: Quote, what: string) =>
  `${whatsAppLink(quote.salesPhone)}?text=${encodeURIComponent(`Hello, I want to book ${what}.`)}`;

// Where they sleep after this day
export function nightOf(stops: Quote["stops"], day: number) {
  let nights = 0;
  const stop = stops.find((item) => day < (nights += item.nights));
  if (!stop) return "End of the tour";
  return stop.cityId === null ? "Night on the train" : `Stay in ${stop.city}`;
}
