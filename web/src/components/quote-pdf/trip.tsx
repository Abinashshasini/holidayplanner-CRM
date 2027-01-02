import { Text, View } from "@react-pdf/renderer";
import { formatTime, shortDay } from "@/lib/format";
import type { Quote, QuoteStep } from "@/lib/types";
import { Icon } from "./icons";
import { color, nightOf, s } from "./style";

const stepIcons = {
  pickup: "car",
  breakfast: "cup",
  freshen: "key",
  checkout: "key",
  place: "pin",
  note: null,
  checkin: "key",
  drop: "car",
  night: "bed",
} as const;

function Step({ step: { kind, time, text, about } }: { step: QuoteStep }) {
  const icon = stepIcons[kind];
  return (
    <View style={[s.row, { marginTop: 6 }]} wrap={false}>
      <View style={{ width: 20, paddingTop: icon ? 2 : 5.5, paddingLeft: icon ? 0 : 3.5 }}>
        {icon ? (
          <Icon name={icon} color={color.orange} />
        ) : (
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color.muted }} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text>
          {time && (
            <Text style={s.strong}>
              {formatTime(time)}
              {kind === "place" ? ", " : "  "}
            </Text>
          )}
          {kind === "place" ? <Text style={s.strong}>{text}</Text> : text}
        </Text>
        {about && <Text style={{ fontSize: 9, lineHeight: 1.45, color: "#4a4640" }}>{about}</Text>}
      </View>
    </View>
  );
}

const TOGETHER = 3; // the name of a day never stands alone at the bottom of a page: these steps stay with it

// The left side of a day: its number at the top, and a line down to the next day
function Row({ day, hasLine, children }: { day?: number; hasLine: boolean; children: React.ReactNode }) {
  return (
    <View style={s.row} wrap={false}>
      <View style={{ width: 48, alignItems: "center", marginRight: 16 }}>
        {day && (
          <View style={{ width: 48, backgroundColor: color.ink, borderRadius: 8, paddingTop: 6, paddingBottom: 5, alignItems: "center" }}>
            <Text style={{ fontSize: 8, lineHeight: 1.1, color: color.gold }}>Day</Text>
            <Text style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.15, color: "#fff" }}>{day}</Text>
          </View>
        )}
        {hasLine && <View style={{ flex: 1, width: 1.5, backgroundColor: color.line }} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

export function Days({ quote }: { quote: Quote }) {
  return (
    <>
      <Text style={s.h2} minPresenceAhead={90} break>
        Day by day
      </Text>
      {quote.days.map((day, i) => {
        const isLast = i === quote.days.length - 1;
        return (
          <View key={day.date}>
            <Row day={i + 1} hasLine={!isLast}>
              <Text style={s.small}>
                {shortDay(day.date)}. {nightOf(quote.stops, i)}
              </Text>
              <Text style={[s.h3, { fontSize: 14, marginBottom: 2 }]}>{day.title}</Text>
              {day.description && <Text style={{ marginBottom: 2 }}>{day.description}</Text>}
              {day.steps.slice(0, TOGETHER).map((step, n) => (
                <Step key={n} step={step} />
              ))}
            </Row>
            {day.steps.slice(TOGETHER).map((step, n) => (
              <Row key={n} hasLine={!isLast}>
                <Step step={step} />
              </Row>
            ))}
            {!isLast && (
              <Row hasLine>
                <View style={{ height: 22 }} />
              </Row>
            )}
          </View>
        );
      })}
    </>
  );
}
