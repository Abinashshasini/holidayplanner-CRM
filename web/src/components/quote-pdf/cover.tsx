import { Image, Link, Page, Text, View } from "@react-pdf/renderer";
import { addDays, formatDate, plural, quoteNumber } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { CoverHeadline } from "./cover-headline";
import { bookingLink, color, s } from "./style";

// The beach, the photos and the torn paper are one picture: public/quote/cover.jpg.
// Only the words on top of it are different for each customer.
export function Cover({ quote }: { quote: Quote }) {
  const endDate = addDays(quote.startDate, quote.nights);

  return (
    <Page size="A4" wrap={false} style={{ fontFamily: "Overused", fontSize: 11, lineHeight: 1.45, letterSpacing: 0.15, color: color.ink }}>
      {/* eslint-disable-next-line jsx-a11y/alt-text -- the PDF library's Image has no alt */}
      <Image src="/quote/cover.jpg" style={{ position: "absolute", top: 0, left: 0, width: 595.5, height: 842 }} />

      <View style={{ height: 666, alignItems: "center", paddingTop: 13 }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- the PDF library's Image has no alt */}
        <Image src="/quote/logo-cover.png" style={{ width: 118, height: 87, marginBottom: 4 }} />
        <CoverHeadline width={345} />
      </View>

      <View style={{ height: 176, alignItems: "center", paddingHorizontal: 122, paddingBottom: 18, justifyContent: "center" }}>
        <Text style={{ fontSize: quote.title.length > 45 ? 16 : 20, fontWeight: 700, lineHeight: 1.2, textAlign: "center" }}>
          {quote.title}
        </Text>
        <Text style={{ marginTop: 6, textAlign: "center" }}>
          {plural(quote.nights, "night")}, {plural(quote.nights + 1, "day")}, {formatDate(quote.startDate)} to {formatDate(endDate)}
        </Text>
        <Text style={{ textAlign: "center" }}>
          Made for <Text style={s.strong}>{quote.customerName}</Text>
        </Text>
        <Link
          src={bookingLink(quote, `quote ${quoteNumber(quote)}`)}
          style={{
            marginTop: 11,
            paddingTop: 8,
            paddingBottom: 6,
            paddingHorizontal: 26,
            borderRadius: 17,
            backgroundColor: color.orange,
            color: "#fff",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Book this tour on WhatsApp
        </Link>
      </View>
    </Page>
  );
}
