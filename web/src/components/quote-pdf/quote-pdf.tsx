import { Document, Page, Text, View } from "@react-pdf/renderer";
import { quoteNumber } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { Booking } from "./booking";
import { Cover } from "./cover";
import { Options } from "./options";
import { Rules } from "./rules";
import { color, readablePhone, s } from "./style";
import { Days, Overview } from "./trip";

const Footer = ({ quote }: { quote: Quote }) => (
  <View
    // An A4 page is 842 high. "bottom" does not work together with the page's lineHeight.
    style={[
      s.row,
      s.small,
      {
        position: "absolute",
        top: 794,
        left: 44,
        right: 44,
        paddingTop: 9,
        borderTopWidth: 1,
        borderTopColor: color.line,
        justifyContent: "space-between",
      },
    ]}
    fixed
  >
    <Text>
      Holiday Planner, quote {quoteNumber(quote)}. Questions? {readablePhone(quote.salesPhone)}
    </Text>
    <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
  </View>
);

// The quote the customer gets
export function QuotePdf({ quote }: { quote: Quote }) {
  return (
    <Document title={`${quote.title}, ${quoteNumber(quote)}`} author="Holiday Planner Tours and Travels" language="en-IN">
      <Cover quote={quote} />
      <Page size="A4" style={s.page}>
        <Footer quote={quote} />
        <Overview quote={quote} />
        <Days quote={quote} />
        <Options quote={quote} />
        <Rules company={quote.document} />
        <Booking quote={quote} />
      </Page>
    </Document>
  );
}
