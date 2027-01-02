import { Text, View } from "@react-pdf/renderer";
import type { QuoteDocument } from "@/lib/types";
import { Icon } from "./icons";
import { color, s, splitLabel, toLines } from "./style";

export function Points({ items, icon }: { items: string[]; icon?: "check" | "cross" }) {
  return items.map((item, i) => (
    <View key={i} style={[s.row, { marginBottom: 4 }]} wrap={false}>
      <View style={{ width: 17, paddingTop: icon ? 2.5 : 5.5 }}>
        {icon ? (
          <Icon name={icon} color={icon === "check" ? color.orange : color.muted} />
        ) : (
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color.orange }} />
        )}
      </View>
      <Text style={{ flex: 1 }}>{item}</Text>
    </View>
  ));
}

export const Title = ({ children }: { children: string }) => (
  <Text style={[s.h3, { fontSize: 14, marginBottom: 8 }]} minPresenceAhead={40}>
    {children}
  </Text>
);

function Included({ inclusions, exclusions }: { inclusions: string[]; exclusions: string[] }) {
  return (
    <View style={[s.row, { marginBottom: 22 }]} wrap={false}>
      {inclusions.length > 0 && (
        <View style={{ flex: 1, paddingRight: 22 }}>
          <Title>Included in the price</Title>
          <Points items={inclusions} icon="check" />
        </View>
      )}
      {exclusions.length > 0 && (
        <View style={{ flex: 1 }}>
          <Title>Not included</Title>
          <Points items={exclusions} icon="cross" />
        </View>
      )}
    </View>
  );
}

// "30 days before arrival: 45%" becomes a row of the table. Other lines go under it.
export function Cancellation({ items }: { items: string[] }) {
  const rows = items.map(splitLabel).filter((row) => row !== null);
  return (
    <View style={{ marginBottom: 22 }} wrap={false}>
      <Title>If you cancel</Title>
      {rows.length > 0 && (
        <View style={{ borderWidth: 1, borderColor: color.line, borderRadius: 8, marginBottom: 9 }}>
          <View
            style={[
              s.row,
              s.small,
              { paddingVertical: 6, paddingHorizontal: 12, backgroundColor: color.paper, borderTopLeftRadius: 7, borderTopRightRadius: 7 },
            ]}
          >
            <Text style={{ width: "45%" }}>You tell us</Text>
            <Text style={{ flex: 1 }}>We charge</Text>
          </View>
          {rows.map(([when, charge]) => (
            <View key={when} style={[s.row, { paddingVertical: 6, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: color.line }]}>
              <Text style={{ width: "45%" }}>{when}</Text>
              <Text style={[s.strong, { flex: 1 }]}>{charge}</Text>
            </View>
          ))}
        </View>
      )}
      <Points items={items.filter((item) => !splitLabel(item))} />
    </View>
  );
}

export function Rules({ company }: { company: QuoteDocument }) {
  const notes = toLines(company.travelNotes);
  const cancellation = toLines(company.cancellationPolicy);
  return (
    <View style={{ marginTop: 14 }}>
      <Included inclusions={toLines(company.inclusions)} exclusions={toLines(company.exclusions)} />
      {notes.length > 0 && (
        <View style={{ marginBottom: 22 }} wrap={false}>
          <Title>Good to know</Title>
          <Points items={notes} />
        </View>
      )}
      {cancellation.length > 0 && <Cancellation items={cancellation} />}
    </View>
  );
}
