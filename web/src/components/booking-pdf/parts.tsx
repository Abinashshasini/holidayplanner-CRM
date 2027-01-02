import { Document, Image, Link, Page, Text, View } from "@react-pdf/renderer";
import { color, s, splitLabel, toLines } from "@/components/quote-pdf/style";
import { formatPhone, whatsAppLink } from "@/lib/format";
import type { Booking } from "@/lib/types";

// The parts that the booking confirmation and the hotel voucher have in common.
// They are read on a phone and at a reception desk, so: big text, one thing on each line, few boxes.

type PaperProps = { title: string; number: string; children: React.ReactNode };

export const Paper = ({ title, number, children }: PaperProps) => (
  <Document title={`${title} ${number}`} author="Holiday Planner Tours and Travels" language="en-IN">
    <Page size="A4" style={[s.page, { fontSize: 11.5, paddingHorizontal: 52, paddingBottom: 26 }]}>
      <View
        style={[
          s.row,
          {
            marginTop: -46,
            marginHorizontal: -52,
            marginBottom: 28,
            paddingVertical: 18,
            paddingHorizontal: 52,
            backgroundColor: color.ink,
            color: "#fff",
            justifyContent: "space-between",
            alignItems: "center",
          },
        ]}
      >
        {/* eslint-disable-next-line jsx-a11y/alt-text -- the PDF library's Image has no alt */}
        <Image src="/quote/logo-light.png" style={{ width: 128 }} />
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ fontSize: 12, color: color.onInk }}>{title}</Text>
          <Text style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.25 }}>{number}</Text>
        </View>
      </View>
      {children}
    </Page>
  </Document>
);

export const Heading = ({ children }: { children: string }) => (
  <Text style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.3, marginTop: 26, marginBottom: 4 }} minPresenceAhead={60}>
    {children}
  </Text>
);

type RowProps = { label: string; value: string | null | undefined | false; isStrong?: boolean };

// The name on the left, the answer on the right, and a thin line below
export function Row({ label, value, isStrong = false }: RowProps) {
  if (!value) return null;
  return (
    <View style={[s.row, { paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: color.line }]} wrap={false}>
      <Text style={{ width: 150, color: color.muted }}>{label}</Text>
      <Text style={{ flex: 1, fontWeight: isStrong ? 700 : 600 }}>{value.replace(/ (am|pm)\b/gi, "\u00a0$1")}</Text>
    </View>
  );
}

// Who to call. The guest needs one or two numbers, not all of them.
export function Help({ booking, issuedOn }: { booking: Booking; issuedOn?: string }) {
  const company = booking.document;
  const desk = toLines(company.contactNumbers).map(splitLabel)[0];
  const phones = [[booking.salesName, formatPhone(booking.salesPhone)], ...(desk ? [desk] : [])];
  return (
    <View style={{ marginTop: "auto", paddingTop: 16 }} wrap={false}>
      <View style={[s.row, { backgroundColor: color.paper, borderRadius: 10, paddingVertical: 14, paddingHorizontal: 18 }]}>
        <Text style={{ width: 132, fontWeight: 700 }}>Need help? Call us.</Text>
        {phones.map(([name, phone]) => (
          <View key={phone} style={{ flex: 1, paddingLeft: 12 }}>
            <Text style={s.small}>{name}</Text>
            <Link src={whatsAppLink(phone)} style={{ color: color.ink, fontWeight: 700, textDecoration: "none" }}>
              {phone}
            </Link>
          </View>
        ))}
      </View>
      <Text style={[s.small, { marginTop: 10, textAlign: "center" }]}>Holiday Planner Tours and Travels, {company.companyAddress}</Text>
      <Text style={[s.small, { textAlign: "center" }]}>
        {[company.gstin && `GSTIN ${company.gstin}`, issuedOn && `issued on ${issuedOn}`].filter(Boolean).join(", ")}
      </Text>
      <Text style={{ marginTop: 5, fontSize: 10, textAlign: "center", color: color.orange }}>
        Your journey, our responsibility. We turn every journey into a beautiful memory.
      </Text>
    </View>
  );
}
