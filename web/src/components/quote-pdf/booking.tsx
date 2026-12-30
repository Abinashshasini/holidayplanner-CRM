import { Image, Link, Text, View } from "@react-pdf/renderer";
import { formatDate, whatsAppLink } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { QrCode } from "./icons";
import { color, readablePhone, s, splitLabel, toLines } from "./style";

const COMPANY = "Holiday Planner Tours and Travels";

function LabelRow({ text }: { text: string }) {
  const parts = splitLabel(text);
  if (!parts) return <Text style={{ marginBottom: 2 }}>{text}</Text>;
  return (
    <View style={[s.row, { marginBottom: 2 }]}>
      <Text style={{ width: 118, color: color.muted }}>{parts[0]}</Text>
      <Text style={[s.strong, { flex: 1 }]}>{parts[1]}</Text>
    </View>
  );
}

function Step({ number, title, text }: { number: number; title: string; text: string }) {
  return (
    <View style={{ flex: 1, paddingRight: 16 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: color.ink, marginBottom: 7 }}>
        <Text style={{ position: "absolute", top: 4.5, width: 22, textAlign: "center", color: "#fff", fontWeight: 700, lineHeight: 1.1 }}>
          {number}
        </Text>
      </View>
      <Text style={s.strong}>{title}</Text>
      <Text style={s.small}>{text}</Text>
    </View>
  );
}

function Payment({ quote }: { quote: Quote }) {
  const details = toLines(quote.document.paymentDetails);
  const { upiId } = quote.document;
  if (details.length === 0 && !upiId) return null;
  return (
    <View style={[s.box, s.row, { marginTop: 18, alignItems: "center" }]}>
      <View style={{ flex: 1, paddingRight: 16 }}>
        <Text style={[s.h3, { marginBottom: 7 }]}>Payment details</Text>
        {details.map((item, i) => (
          <LabelRow key={i} text={item} />
        ))}
        {upiId && <LabelRow text={`UPI ID: ${upiId}`} />}
      </View>
      {upiId && (
        <View style={{ alignItems: "center" }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 8, padding: 10 }}>
            <QrCode text={`upi://pay?${new URLSearchParams({ pa: upiId, pn: COMPANY, cu: "INR" })}`.replace(/\+/g, "%20")} size={86} />
          </View>
          <Text style={[s.small, { marginTop: 5 }]}>Scan with any UPI app</Text>
        </View>
      )}
    </View>
  );
}

export function Booking({ quote }: { quote: Quote }) {
  const { document: company } = quote;
  const { advancePercent = 0 } = company;
  const contacts = toLines(company.contactNumbers).map((item) => splitLabel(item) ?? ["", item]);
  const phone = readablePhone(quote.salesPhone);
  const pay = advancePercent > 0 ? `Pay ${advancePercent}% of the price` : "Pay the booking amount";

  return (
    // One page holds everything a customer needs to say yes
    <View wrap={false}>
      <View style={{ marginBottom: 22 }}>
        <Text style={s.h2}>How to book</Text>
        <View style={s.row}>
          <Step
            number={1}
            title={quote.options.length > 1 ? "Choose your option" : "Tell us yes"}
            text={`Call or WhatsApp ${quote.salesName} on ${phone}, by ${formatDate(quote.validUntil)}.`}
          />
          <Step number={2} title={pay} text="By UPI, NEFT, RTGS or cash. Send us a photo of the receipt." />
          <Step number={3} title="Get your confirmation" text="We book everything for you and send you the papers." />
        </View>
        <Payment quote={quote} />
      </View>

      <View style={{ backgroundColor: color.ink, color: "#fff", borderRadius: 10, padding: 20 }}>
        <Text>If you need any more information, please call us. We are happy to help you at any time.</Text>
        <Text style={{ marginTop: 8, color: color.onInk }}>With warm regards,</Text>
        <Text style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>{quote.salesName}</Text>
        <Link src={whatsAppLink(quote.salesPhone)} style={{ color: color.gold, fontWeight: 600, textDecoration: "none" }}>
          {phone}
        </Link>
        {contacts.length > 0 && (
          <View style={[s.row, { flexWrap: "wrap", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#4a463d" }]}>
            {contacts.map(([label, value]) => (
              <View key={value} style={{ width: "33.3%", paddingRight: 8 }}>
                <Text style={{ fontSize: 9, color: color.onInk }}>{label}</Text>
                <Text style={s.strong}>{value}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={[s.row, { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#4a463d", alignItems: "center" }]}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- the PDF library's Image has no alt */}
          <Image src="/quote/logo-light.png" style={{ width: 104, marginRight: 20 }} />
          <View style={{ flex: 1, fontSize: 9, color: color.onInk }}>
            <Text>
              {COMPANY}
              {company.gstin && `, GSTIN ${company.gstin}`}
            </Text>
            <Text>{company.companyAddress}</Text>
            <Text>{[company.companyPhone, company.companyEmail, company.companyWebsite].filter(Boolean).join(", ")}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
