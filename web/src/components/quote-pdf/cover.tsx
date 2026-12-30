import { Image, Page, Text, View } from "@react-pdf/renderer";
import { addDays, formatDate, formatRupees, plural, quoteNumber } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { color, people, s } from "./style";

// The top of the photo is made darker in the file itself, so white text is easy to read on it
const PHOTO_HEIGHT = 630;

function Route({ stops }: Pick<Quote, "stops">) {
  return (
    <View style={s.row}>
      {stops.map((stop, i) => (
        <View key={i} style={{ flexGrow: stop.nights, flexBasis: 0 }}>
          <View style={[s.row, { alignItems: "center", marginBottom: 7 }]}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color.orange }} />
            <View style={{ flex: 1, height: 2, backgroundColor: color.orange }} />
          </View>
          <Text style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.3 }}>{stop.city}</Text>
          <Text style={s.small}>{plural(stop.nights, "night")}</Text>
        </View>
      ))}
      <View>
        <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: color.orange, marginBottom: 7 }} />
        <Text style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.3 }}>Home</Text>
      </View>
    </View>
  );
}

function Fact({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View style={{ flex: 1, paddingRight: 12 }}>
      <Text style={s.small}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.35 }}>{value}</Text>
      <Text style={s.small}>{note}</Text>
    </View>
  );
}

export function Cover({ quote }: { quote: Quote }) {
  const totals = quote.options.map((option) => option.price.total);
  const endDate = addDays(quote.startDate, quote.nights);

  return (
    <Page size="A4" style={{ fontFamily: "Overused", fontSize: 10, lineHeight: 1.45, color: color.ink }}>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: PHOTO_HEIGHT }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- the PDF library's Image has no alt */}
        <Image src="/quote/cover.jpg" style={{ width: "100%", height: PHOTO_HEIGHT, objectFit: "cover", objectPosition: "50% 50%" }} />
      </View>

      <View style={{ height: PHOTO_HEIGHT, paddingHorizontal: 44, paddingTop: 36, color: "#fff" }}>
        <View style={[s.row, { justifyContent: "space-between", alignItems: "center" }]}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- the PDF library's Image has no alt */}
          <Image src="/quote/logo-light.png" style={{ width: 138 }} />
          <Text>Quote {quoteNumber(quote)}</Text>
        </View>
        <Text style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1, marginTop: 38, maxWidth: 440 }}>
          {quote.title}
        </Text>
        <Text style={{ fontSize: 15, marginTop: 12 }}>
          {plural(quote.nights, "night")}, {plural(quote.nights + 1, "day")}, made for {quote.customerName}
        </Text>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 44, paddingTop: 28, paddingBottom: 32, justifyContent: "space-between" }}>
        <Route stops={quote.stops} />
        <View style={[s.row, { paddingTop: 20, borderTopWidth: 1, borderTopColor: color.line }]}>
          <Fact label="Travel dates" value={formatDate(quote.startDate)} note={`to ${formatDate(endDate)}`} />
          <Fact label="Travellers" value={people(quote.adults, quote.childrenAges.length)} note={plural(quote.rooms, "room")} />
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.small}>{totals.length > 1 ? "Price for everyone, from" : "Price for everyone"}</Text>
            <Text style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.15, letterSpacing: -0.5 }}>
              {formatRupees(Math.min(...totals))}
            </Text>
            <Text style={s.small}>with GST, valid until {formatDate(quote.validUntil)}</Text>
          </View>
        </View>
      </View>
    </Page>
  );
}
