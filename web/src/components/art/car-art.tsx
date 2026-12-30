const wheel = (x: number, y = 58) => (
  <g key={x}>
    <circle cx={x} cy={y} r="9.500" fill="#1b1a17" />
    <circle cx={x} cy={y} r="4" fill="#e9e4da" />
  </g>
);

type Shape = { body: string; glass: string; wheels: number[] };

const sedan: Shape = {
  body: "M6 56V44C6 39 10 37 16 36L32 33C40 23 48 19 60 19H74C84 19 91 24 99 33L113 36C119 37 121 41 121 46V56Z",
  glass: "M39 33C45 27 51 25 59 25H64V33ZM69 25H74C81 25 86 28 91 33H69Z",
  wheels: [32, 97],
};
const suv: Shape = {
  body: "M6 57V38C6 34 9 32 14 31L20 14C21 11 24 10 28 10H80C86 10 90 12 93 17L102 30L115 33C120 34 122 38 122 43V57Z",
  glass: "M27 30L31 17H48V30ZM53 17H69V30H53ZM74 17H80C84 17 86 18 88 21L94 30H74Z",
  wheels: [31, 98],
};
const van: Shape = {
  body: "M5 57V12C5 7 8 5 13 5H96C102 5 106 7 109 13L119 34C121 38 122 41 122 45V57Z",
  glass: "M12 13H30V29H12ZM35 13H53V29H35ZM58 13H76V29H58ZM81 13H98L107 29H81Z",
  wheels: [28, 99],
};

const shapeFor = (seats: number) => (seats <= 5 ? sedan : seats <= 9 ? suv : van);

// The drawing follows the number of seats: a sedan, a big car or a van
export function CarArt({ seats, className = "" }: { seats: number; className?: string }) {
  const { body, glass, wheels } = shapeFor(seats);
  return (
    <svg aria-hidden viewBox="0 0 128 70" className={className}>
      <ellipse cx="64" cy="67" rx="56" ry="2.500" fill="#1b1a17" fillOpacity=".12" />
      <path d={body} fill="#d3d6d9" />
      <path d="M6 50H121.500V56H6Z" fill="#a9aeb3" fillOpacity=".8" />
      <path d={glass} fill="#56616b" />
      <path d="M115 39H121V44H115Z" fill="#f8dc97" />
      <path d="M6 40H10V46H6Z" fill="#c14a16" />
      {wheels.map((x) => wheel(x))}
    </svg>
  );
}
