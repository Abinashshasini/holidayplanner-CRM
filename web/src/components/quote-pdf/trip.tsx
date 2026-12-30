import { Text, View } from "@react-pdf/renderer";
import { addDays, formatDate, plural, roomSummary, travellers } from "@/lib/format";
import { mealPlans, type Quote } from "@/lib/types";
import { Icon } from "./icons";
import { color, joinNames, s, shortDay } from "./style";

function Fact({ label, value }: { label: string; value: string | null | undefined | false }) {
  if (!value) return null;
  return (
    <View style={{ width: "50%", paddingRight: 14, marginBottom: 11 }}>
      <Text style={s.small}>{label}</Text>
      <Text style={s.strong}>{value}</Text>
    </View>
  );
}

// The letter and the list of what the customer asked for
export function Overview({ quote }: { quote: Quote }) {
  const { vehicle, refresh } = quote;
  const plans = new Set(quote.options.flatMap((option) => option.stays.map((stay) => stay.mealPlan)));
  const [plan] = plans;

  return (
    <>
      <Text style={[s.h2, { marginBottom: 8 }]}>Dear {quote.customerName},</Text>
      <Text style={{ fontSize: 10.5, marginBottom: 20 }}>
        {quote.message ??
          `Greetings from Holiday Planner Tours and Travels! Thank you for choosing us for your trip to ${joinNames(quote.stops.map((stop) => stop.city))}. As we discussed, here is your plan for ${plural(quote.nights, "night")} and ${plural(quote.nights + 1, "day")}: what you see each day, where you stay and what it costs. Tell us what you would like to change, and we will send you a new version. We look forward to giving you a trip you will remember.`}
      </Text>

      <View style={[s.box, { paddingBottom: 7, marginBottom: 28 }]} wrap={false}>
        <Text style={[s.h3, { fontSize: 14, marginBottom: 11 }]}>Your package</Text>
        <View style={[s.row, { flexWrap: "wrap" }]}>
          <Fact label="Check-in" value={formatDate(quote.startDate)} />
          <Fact label="Check-out" value={formatDate(addDays(quote.startDate, quote.nights))} />
          <Fact label="Travellers" value={travellers(quote.adults, quote.childrenAges)} />
          <Fact label="Rooms" value={`${roomSummary(quote.rooms, quote.extraBeds)}, for ${plural(quote.nights, "night")}`} />
          <Fact label="Route" value={quote.stops.map((stop) => `${stop.city} (${plural(stop.nights, "night")})`).join(", ")} />
          <Fact label="Meals" value={plans.size === 1 && mealPlans[plan]} />
          <Fact
            label="Your private vehicle"
            value={
              vehicle &&
              `${vehicle.count > 1 ? `${vehicle.count} x ` : ""}${vehicle.name}, up to ${vehicle.kmPerDay} km a day for ${plural(vehicle.days, "day")}`
            }
          />
          <Fact label="Room to freshen up" value={refresh && `${plural(refresh.rooms, "room")} in ${refresh.city} on arrival`} />
          <Fact label="Arrival" value={quote.arrival} />
          <Fact label="Departure" value={quote.departure} />
        </View>
      </View>
    </>
  );
}

function Tag({ icon, children }: { icon: "bed" | "cup"; children: string }) {
  return (
    <View style={[s.row, { alignItems: "center", marginRight: 16 }]}>
      <Icon name={icon} color={color.orange} />
      <Text style={{ marginLeft: 5, fontSize: 9.5, fontWeight: 600 }}>{children}</Text>
    </View>
  );
}

export function Days({ quote }: { quote: Quote }) {
  // Where they sleep on each night: ["Puri", "Puri", "Bhubaneswar"]
  const nights = quote.stops.flatMap((stop, i) => Array.from({ length: stop.nights }, () => ({ stop: i, city: stop.city })));
  const hasBreakfast = (night?: { stop: number }) =>
    night !== undefined && quote.options.every((option) => option.stays[night.stop].mealPlan !== "EP");

  return (
    <>
      <Text style={s.h2} minPresenceAhead={90}>
        Day by day
      </Text>
      {quote.days.map((day, i) => {
        const isLast = i === quote.days.length - 1;
        return (
          <View key={day.date} style={s.row} wrap={false}>
            <View style={{ width: 48, alignItems: "center", marginRight: 16 }}>
              <View
                style={{ width: 48, backgroundColor: color.ink, borderRadius: 8, paddingTop: 6, paddingBottom: 5, alignItems: "center" }}
              >
                <Text style={{ fontSize: 8, lineHeight: 1.1, color: color.gold }}>Day</Text>
                <Text style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.15, color: "#fff" }}>{i + 1}</Text>
              </View>
              {!isLast && <View style={{ flex: 1, width: 1.5, backgroundColor: color.line }} />}
            </View>
            <View style={{ flex: 1, paddingBottom: isLast ? 0 : 22 }}>
              <Text style={s.small}>{shortDay(day.date)}</Text>
              <Text style={[s.h3, { fontSize: 14, marginBottom: 4 }]}>{day.title}</Text>
              {day.description && <Text style={{ marginBottom: 6 }}>{day.description}</Text>}
              {day.places.length > 0 && (
                <View style={[s.row, { flexWrap: "wrap", marginBottom: 4 }]}>
                  {day.places.map((place, n) => (
                    <View key={n} style={[s.row, { width: "50%", paddingRight: 10, marginBottom: 3 }]}>
                      <View
                        style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color.orange, marginTop: 5.5, marginRight: 7 }}
                      />
                      <Text style={{ flex: 1 }}>{place}</Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={[s.row, { marginTop: 3 }]}>
                {hasBreakfast(nights[i - 1]) && <Tag icon="cup">Breakfast at the hotel</Tag>}
                {isLast ? (
                  <Text style={{ fontSize: 9.5, fontWeight: 600 }}>End of your tour</Text>
                ) : (
                  <Tag icon="bed">{`Night in ${nights[i].city}`}</Tag>
                )}
              </View>
            </View>
          </View>
        );
      })}
    </>
  );
}
