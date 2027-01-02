import { Text, View } from "@react-pdf/renderer";
import { Points } from "@/components/quote-pdf/rules";
import { color, s, toLines } from "@/components/quote-pdf/style";
import { voucherNumber } from "@/lib/booking";
import { formatDate, formatPhone, plural, roomSummary, roomText, travellers } from "@/lib/format";
import { mealPlans, type Booking, type BookingStay } from "@/lib/types";
import { Heading, Help, Paper, Row } from "./parts";

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });

const indianDay = (time: string | null) => (time ? new Date(time) : new Date()).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const BigDate = ({ label, date }: { label: string; date: string }) => (
  <View style={{ flex: 1 }}>
    <Text style={{ color: color.muted }}>{label}</Text>
    <Text style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.25, letterSpacing: -0.3 }}>{formatDate(date)}</Text>
    <Text style={{ color: color.muted }}>{weekday(date)}</Text>
  </View>
);

// The guest shows this at the reception. One for each hotel, made after the hotel said yes.
// The hotel, the dates and the guest are what the reception looks for, so they are the biggest.
export function VoucherPdf({ booking, stay }: { booking: Booking; stay: BookingStay }) {
  const nights = Math.round((Date.parse(stay.checkOut) - Date.parse(stay.checkIn)) / 86_400_000);
  const notes = toLines(booking.voucherNotes);

  return (
    <Paper title="Hotel voucher" number={voucherNumber(booking, stay.position)}>
      <Text style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.5 }}>{stay.hotel}</Text>
      <Text style={{ marginTop: 6, fontSize: 12.5 }}>{stay.address ?? stay.city}</Text>
      {stay.phone && <Text style={{ fontSize: 12.5 }}>{formatPhone(stay.phone)}</Text>}

      <View
        style={[
          s.row,
          { marginTop: 20, marginBottom: 14, paddingVertical: 17, paddingHorizontal: 20, backgroundColor: color.paper, borderRadius: 10 },
        ]}
      >
        <BigDate label="Check-in" date={stay.checkIn} />
        {nights > 0 && <BigDate label="Check-out" date={stay.checkOut} />}
        <View style={{ width: nights > 0 ? 80 : 200 }}>
          <Text style={{ color: color.muted }}>Stay</Text>
          <Text style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.25, letterSpacing: -0.3 }}>
            {nights > 0 ? plural(nights, "night") : "A few hours"}
          </Text>
          {nights === 0 && <Text style={{ color: color.muted }}>To freshen up on arrival</Text>}
        </View>
      </View>

      <Row label="Guest name" value={booking.guestName} isStrong />
      <Row label="Travellers" value={travellers(booking.adults, booking.childrenAges)} />
      <Row label="Rooms" value={roomSummary(stay.roomLines)} />
      {stay.roomLines.length === 1 ? (
        <>
          <Row label="Room type" value={stay.roomLines[0].roomType} />
          <Row label="Meals" value={mealPlans[stay.roomLines[0].mealPlan]} />
        </>
      ) : (
        <Row label="Room types" value={stay.roomLines.map(roomText).join("\n")} />
      )}
      <Row label="Hotel's booking no." value={stay.hotelReference} />

      {notes.length > 0 && (
        <View wrap={false}>
          <Heading>At the hotel</Heading>
          <View style={{ marginTop: 4 }}>
            <Points items={notes} />
          </View>
        </View>
      )}
      <Help booking={booking} issuedOn={formatDate(indianDay(stay.confirmedAt))} />
    </Paper>
  );
}
