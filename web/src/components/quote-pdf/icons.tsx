import { Path, Rect, Svg } from "@react-pdf/renderer";
import { encode } from "uqr";

type IconProps = { size?: number; color: string };

// The same drawings as the Lucide icons in the CRM. The PDF library cannot use that package.
const drawings = {
  bed: ["M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8", "M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4", "M12 4v6", "M2 18h20"],
  cup: ["M10 2v2", "M14 2v2", "M6 2v2", "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"],
  check: ["M20 6 9 17l-5-5"],
  cross: ["M18 6 6 18", "M6 6l12 12"],
};

export function Icon({ name, size = 11, color }: IconProps & { name: keyof typeof drawings }) {
  return (
    <Svg viewBox="0 0 24 24" style={{ width: size, height: size }}>
      {drawings[name].map((d) => (
        <Path key={d} d={d} stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
    </Svg>
  );
}

const star =
  "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z";

export function Stars({ count, color }: { count: number; color: string }) {
  return Array.from({ length: count }, (_, i) => (
    <Svg key={i} viewBox="0 0 24 24" style={{ width: 8, height: 8, marginRight: 1 }}>
      <Path d={star} fill={color} />
    </Svg>
  ));
}

// A QR code is a grid of black squares. Squares next to each other are drawn as one bar,
// so no thin white lines show between them.
export function QrCode({ text, size }: { text: string; size: number }) {
  const { data, size: cells } = encode(text, { ecc: "M", border: 0 });
  const bars = data.flatMap((row, y) => {
    const found: { x: number; y: number; width: number }[] = [];
    row.forEach((isDark, x) => {
      if (!isDark) return;
      if (row[x - 1]) found[found.length - 1].width += 1;
      else found.push({ x, y, width: 1 });
    });
    return found;
  });
  return (
    <Svg viewBox={`0 0 ${cells} ${cells}`} style={{ width: size, height: size }}>
      {bars.map(({ x, y, width }) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width={width} height={1.02} fill="#000" />
      ))}
    </Svg>
  );
}
