import { Link, Text, View } from "@react-pdf/renderer";
import { byHotel, formatRupees, plural, quoteNumber, roomText } from "@/lib/format";
import type { Quote, QuoteOption, QuoteStay } from "@/lib/types";
import { Stars } from "./icons";
import { bookingLink, color, people, s } from "./style";

// One hotel with all its rooms
function Stay({ place, rooms, isFirst }: { place: string; rooms: QuoteStay[]; isFirst: boolean }) {
  const [{ hotel, stars }] = rooms;
  const similar = [...new Set(rooms.flatMap((line) => line.similar))];
  return (
    <View style={{ paddingVertical: 9, borderTopWidth: isFirst ? 0 : 1, borderTopColor: color.line }}>
      <Text style={s.small}>{place}</Text>
      <View style={[s.row, { alignItems: "center", flexWrap: "wrap" }]}>
        <Text style={{ fontSize: 11, fontWeight: 700, marginRight: 6 }}>{hotel}</Text>
        {stars && <Stars count={stars} color={color.orange} />}
      </View>
      {rooms.map((line, i) => (
        <Text key={i}>{roomText(line)}</Text>
      ))}
      {similar.length > 0 && <Text style={s.small}>or similar: {similar.join(", ")}</Text>}
    </View>
  );
}

type OptionProps = { quote: Quote; option: QuoteOption; index: number; width: string };

function Option({ quote, option, index, width }: OptionProps) {
  const { price } = option;
  const isOnly = quote.options.length === 1;
  const { advancePercent = 0 } = quote.document;
  const what = `${isOnly ? "" : `option ${index + 1} of `}quote ${quoteNumber(quote)}`;

  return (
    <View style={{ width, borderWidth: 1, borderColor: color.line, borderRadius: 10, marginBottom: 14 }}>
      <View style={{ backgroundColor: color.paper, padding: 15, borderTopLeftRadius: 9, borderTopRightRadius: 9 }}>
        {!isOnly && <Text style={{ color: color.orange, fontWeight: 600 }}>Option {index + 1}</Text>}
        <Text style={s.h3}>{option.name}</Text>
        <Text style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.5, marginTop: 5 }}>
          {formatRupees(price.total)}
        </Text>
        <Text style={s.small}>
          for {people(quote.adults, quote.childrenAges.length)}, with {quote.gstPercent}% GST
        </Text>
        {price.discount > 0 && (
          <Text style={{ fontSize: 9, fontWeight: 600 }}>
            {price.quoted
              ? `${formatRupees(price.quoted)} minus ${formatRupees(price.discount)} discount`
              : `${formatRupees(price.discount)} discount is already taken off`}
          </Text>
        )}
      </View>
      <View style={{ flexGrow: 1, paddingHorizontal: 15 }}>
        {quote.refresh && option.refresh && (
          <Stay place={`${quote.refresh.city}, to freshen up on arrival`} rooms={[option.refresh]} isFirst />
        )}
        {option.stays.flatMap((lines, i) =>
          byHotel(lines).map((rooms, n) => (
            <Stay
              key={`${i}-${n}`}
              place={`${quote.stops[i].city}, ${plural(quote.stops[i].nights, "night")}`}
              rooms={rooms}
              isFirst={i === 0 && n === 0 && !quote.refresh}
            />
          )),
        )}
      </View>
      <View style={{ padding: 15, paddingTop: 5 }}>
        <Link
          src={bookingLink(quote, what)}
          style={{
            backgroundColor: color.orange,
            color: "#fff",
            borderRadius: 7,
            paddingTop: 9,
            paddingBottom: 7,
            fontWeight: 600,
            textAlign: "center",
            textDecoration: "none",
          }}
        >
          {isOnly ? "Book on WhatsApp" : `Book option ${index + 1} on WhatsApp`}
        </Link>
        {advancePercent > 0 && (
          <Text style={[s.small, { marginTop: 6, textAlign: "center" }]}>
            Pay {formatRupees(Math.round((price.total * advancePercent) / 100))} to confirm
          </Text>
        )}
      </View>
    </View>
  );
}

export function Options({ quote }: { quote: Quote }) {
  const { options } = quote;
  const isOnly = options.length === 1;
  // Two next to each other, so they are easy to compare
  const pairs = Array.from({ length: Math.ceil(options.length / 2) }, (_, i) => options.slice(i * 2, i * 2 + 2));

  return pairs.map((pair, row) => (
    <View key={row} style={{ marginTop: row === 0 ? 30 : 0 }} wrap={false}>
      {row === 0 && <Text style={s.h2}>{isOnly ? "Your hotels and price" : "Choose your hotels"}</Text>}
      <View style={[s.row, { justifyContent: "space-between" }]}>
        {pair.map((option, i) => (
          <Option key={i} quote={quote} option={option} index={row * 2 + i} width={isOnly ? "100%" : "48.6%"} />
        ))}
      </View>
    </View>
  ));
}
