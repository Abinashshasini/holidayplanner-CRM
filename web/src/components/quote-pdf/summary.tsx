import { Text, View } from "@react-pdf/renderer";
import {
  addDays,
  byHotel,
  cityNames,
  formatDate,
  formatRupees,
  plural,
  roomSummary,
  shortDay,
  timeAndPlace,
  travellers,
} from "@/lib/format";
import { mealPlans, type Quote, type QuoteOption } from "@/lib/types";
import { Stars } from "./icons";
import { color, joinNames, nightOf, people, s } from "./style";

// The whole trip on one page: the price, the hotels and every day in one line.
// Most people look at this page first on a phone. The details are on the pages after it.

function Fact({ label, value }: { label: string; value: string | null | undefined | false }) {
  if (!value) return null;
  return (
    <View style={{ width: "33.3%", paddingRight: 12, marginBottom: 9 }}>
      <Text style={s.small}>{label}</Text>
      <Text style={s.strong}>{value}</Text>
    </View>
  );
}

function Price({ quote, option, index }: { quote: Quote; option: QuoteOption; index: number }) {
  const { options, stops } = quote;
  return (
    <View
      style={[
        s.row,
        {
          justifyContent: "space-between",
          paddingTop: index === 0 ? 0 : 11,
          marginTop: index === 0 ? 0 : 11,
          borderTopWidth: index === 0 ? 0 : 1,
          borderTopColor: "#45423b",
        },
      ]}
      wrap={false}
    >
      <View style={{ flex: 1, paddingRight: 16 }}>
        <Text style={{ color: color.gold, fontWeight: 600 }}>
          {options.length > 1 ? `Option ${index + 1}: ` : ""}
          {option.name}
        </Text>
        {option.stays.flatMap((lines, i) =>
          byHotel(lines).map(([{ hotelId, hotel, stars }]) => (
            <View key={`${i}-${hotelId}`} style={[s.row, { alignItems: "center", marginTop: 3 }]}>
              <Text style={{ width: 118, fontSize: 9, color: color.onInk }}>
                {stops[i].city}, {plural(stops[i].nights, "night")}
              </Text>
              <Text style={{ color: "#fff", fontWeight: 600, marginRight: 6, maxWidth: 170 }}>{hotel}</Text>
              {stars && <Stars count={stars} color={color.gold} />}
            </View>
          )),
        )}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontSize: options.length > 1 ? 19 : 25, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.5, color: "#fff" }}>
          {formatRupees(option.price.total)}
        </Text>
        <Text style={{ fontSize: 9, color: color.onInk }}>for {people(quote.adults, quote.childrenAges.length)}</Text>
        <Text style={{ fontSize: 9, color: color.onInk }}>{quote.gstPercent}% GST is in it</Text>
      </View>
    </View>
  );
}

export function Summary({ quote }: { quote: Quote }) {
  const { vehicle, refresh } = quote;
  const plans = new Set(quote.options.flatMap((option) => option.stays.flat().map((stay) => stay.mealPlan)));
  const [plan] = plans;
  // Printed here only when it is the same everywhere. Every hotel also shows its own rooms.
  const rooms = new Set(quote.options.flatMap((option) => option.stays.filter((lines) => lines.length > 0).map(roomSummary)));

  return (
    <>
      <Text style={[s.h2, { marginBottom: 6 }]}>Dear {quote.customerName},</Text>
      <Text style={{ marginBottom: 16 }}>
        {quote.message ??
          `Thank you for choosing Holiday Planner for your trip to ${joinNames(cityNames(quote.stops))}. This page shows the whole trip: the price, the hotels and every day. The next pages tell you more. If you want to change something, tell us, and we will send you a new version.`}
      </Text>

      <View style={{ backgroundColor: color.ink, borderRadius: 10, padding: 16, marginBottom: 12 }}>
        {quote.options.map((option, i) => (
          <Price key={i} quote={quote} option={option} index={i} />
        ))}
      </View>

      <View style={[s.box, s.row, { flexWrap: "wrap", padding: 16, paddingBottom: 7, marginBottom: 20 }]} wrap={false}>
        <Fact label="Check-in" value={formatDate(quote.startDate)} />
        <Fact label="Check-out" value={formatDate(addDays(quote.startDate, quote.nights))} />
        <Fact label="Travellers" value={travellers(quote.adults, quote.childrenAges)} />
        <Fact label="Arrival" value={timeAndPlace(quote.arrivalTime, quote.arrival)} />
        <Fact label="Departure" value={timeAndPlace(quote.departureTime, quote.departure)} />
        <Fact label="Meals" value={plans.size === 1 && mealPlans[plan]} />
        <Fact
          label="Your private vehicle"
          value={
            vehicle &&
            `${vehicle.count > 1 ? `${vehicle.count} x ` : ""}${vehicle.name}, up to ${vehicle.kmPerDay} km a day for ${plural(vehicle.days, "day")}`
          }
        />
        <Fact label="Rooms" value={rooms.size === 1 && `${[...rooms][0]} each night`} />
        <Fact label="Room to freshen up" value={refresh && `${plural(refresh.rooms, "room")} in ${refresh.city} on arrival`} />
      </View>

      <Text style={[s.h3, { fontSize: 14, marginBottom: 4 }]} minPresenceAhead={60}>
        Your days
      </Text>
      {quote.days.map((day, i) => (
        <View
          key={day.date}
          style={[s.row, { paddingVertical: 5, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: color.line }]}
          wrap={false}
        >
          <Text style={{ width: 44, fontWeight: 700, color: color.orange }}>Day {i + 1}</Text>
          <Text style={{ width: 72, color: color.muted }}>{shortDay(day.date)}</Text>
          <Text style={[s.strong, { flex: 1, paddingRight: 12 }]}>{day.title}</Text>
          <Text style={{ width: 118, color: color.muted, textAlign: "right" }}>{nightOf(quote.stops, i)}</Text>
        </View>
      ))}
    </>
  );
}
