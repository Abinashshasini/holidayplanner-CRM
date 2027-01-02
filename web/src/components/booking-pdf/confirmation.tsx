import { Text, View } from "@react-pdf/renderer";
import { Icon } from "@/components/quote-pdf/icons";
import { Points } from "@/components/quote-pdf/rules";
import { color, joinNames, s, splitLabel, toLines } from "@/components/quote-pdf/style";
import { bookingNumber } from "@/lib/booking";
import { addDays, cityNames, formatDate, formatRupees, plural, roomText, shortDay, timeAndPlace, travellers } from "@/lib/format";
import { type Booking, type BookingStay } from "@/lib/types";
import { Heading, Help, Paper, Row } from "./parts";

function HotelRow({ stay }: { stay: BookingStay }) {
  const isDayUse = stay.checkIn === stay.checkOut;
  return (
    <View style={[s.row, { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: color.line }]} wrap={false}>
      <View style={{ width: 150, paddingRight: 10 }}>
        <Text style={{ color: color.muted }}>{stay.city}</Text>
        <Text style={s.strong}>
          {isDayUse ? shortDay(stay.checkIn) : `${shortDay(stay.checkIn).slice(5)} to ${shortDay(stay.checkOut).slice(5)}`}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.35 }}>{stay.hotel}</Text>
        {isDayUse && <Text style={{ color: color.muted }}>To freshen up on arrival</Text>}
        {stay.roomLines.map((line, i) => (
          <Text key={i} style={{ color: color.muted }}>
            {roomText(line)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const lastPayment = ({ payments }: Booking) => payments[payments.length - 1];

// Says that the money arrived and the trip is booked. Made after the first payment.
// The first page has the trip. The rules come after it, so they never crowd the important part.
export function ConfirmationPdf({ booking }: { booking: Booking }) {
  const { vehicle, total, paid } = booking;
  const balance = Math.max(0, total - paid);
  const notes = toLines(booking.bookingNotes);
  const cancellation = toLines(booking.document.cancellationPolicy);

  return (
    <Paper title="Booking confirmation" number={bookingNumber(booking)}>
      <View style={[s.row, { alignItems: "center", marginBottom: 5 }]}>
        <Icon name="check" size={15} color={color.leaf} />
        <Text style={{ marginLeft: 7, fontWeight: 700, color: color.leaf }}>Confirmed</Text>
      </View>
      <Text style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.4 }}>{booking.guestName}, your trip is booked</Text>
      <Text style={{ marginTop: 7, marginBottom: 10 }}>
        Thank you for choosing Holiday Planner. We received your payment, and we look forward to showing you{" "}
        {joinNames(cityNames(booking.stops))}.
      </Text>

      <Row label="Tour" value={booking.title} />
      <Row label="Travellers" value={travellers(booking.adults, booking.childrenAges)} />
      <Row
        label="Arrival"
        value={[formatDate(booking.startDate), timeAndPlace(booking.arrivalTime, booking.arrival)].filter(Boolean).join(", ")}
      />
      <Row
        label="Departure"
        value={[formatDate(addDays(booking.startDate, booking.nights)), timeAndPlace(booking.departureTime, booking.departure)]
          .filter(Boolean)
          .join(", ")}
      />
      <Row
        label="Vehicle"
        value={vehicle && `${vehicle.count > 1 ? `${vehicle.count} x ` : ""}${vehicle.name}, for ${plural(vehicle.days, "day")}`}
      />

      <Heading>{booking.stays.length > 1 ? "Your hotels" : "Your hotel"}</Heading>
      {booking.stays.map((stay) => (
        <HotelRow key={stay.id} stay={stay} />
      ))}

      <View wrap={false}>
        <Heading>Payment</Heading>
        <Row label="Total, with GST" value={formatRupees(total)} />
        <Row
          label="Received"
          value={`${formatRupees(paid)}${booking.payments.length > 0 ? `, ${booking.payments.length > 1 ? "last " : ""}on ${formatDate(lastPayment(booking).paidOn)}` : ""}`}
        />
        <View style={[s.row, { alignItems: "center", paddingTop: 9 }]}>
          <Text style={{ width: 150, fontWeight: 700 }}>Balance to pay</Text>
          <Text style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.2 }}>
            {balance > 0 ? formatRupees(balance) : "Nothing, paid in full"}
          </Text>
        </View>
      </View>

      {cancellation.length > 0 && (
        <View wrap={false}>
          <Heading>If you cancel</Heading>
          {cancellation.map(splitLabel).map((row) => row && <Row key={row[0]} label={row[0]} value={row[1]} />)}
          <Text style={{ marginTop: 9 }}>{cancellation.filter((item) => !splitLabel(item)).join(" ")}</Text>
        </View>
      )}
      {notes.length > 0 && (
        <View wrap={false}>
          <Heading>Please note</Heading>
          <View style={{ marginTop: 4 }}>
            <Points items={notes} />
          </View>
        </View>
      )}
      <Help booking={booking} />
    </Paper>
  );
}
