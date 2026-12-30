// Small building blocks for the drawings. Each one stands on y = 0,
// so a scene only has to say where it goes and how big it is.

type Place = { x: number; y: number; scale?: number };

const at = ({ x, y, scale = 1 }: Place) => `translate(${x} ${y}) scale(${scale})`;

type TempleProps = Place & { wall: string; shade: string; flag?: string };

// A deula: the tall curved tower of an Odisha temple
export function Deula({ wall, shade, flag = "#d9774a", ...place }: TempleProps) {
  return (
    <g transform={at(place)}>
      <path d="M-24 0V-26C-24-62-13-84-8-96H8C13-84 24-62 24-26V0Z" fill={wall} />
      <path d="M0-96H8C13-84 24-62 24-26V0H0Z" fill={shade} />
      <path
        d="M-23-30H23M-21.500-46H21.500M-18.500-60H18.500M-14.500-74H14.500M-11-85H11"
        stroke="#1b1a17"
        strokeOpacity=".13"
        strokeWidth="1.500"
      />
      <ellipse cx="0" cy="-99" rx="13" ry="4.500" fill={wall} />
      <path d="M-4-103H4L2-110H-2Z" fill={shade} />
      <path d="M0-110V-130" stroke={shade} strokeWidth="1.500" />
      <path d="M0-130L17-125L0-119Z" fill={flag} />
      <path d="M-6 0V-13A6 6 0 0 1 6-13V0Z" fill="#1b1a17" fillOpacity=".42" />
    </g>
  );
}

// A jagamohana: the hall with a stepped roof in front of the tower
export function Hall({ wall, shade, ...place }: TempleProps) {
  return (
    <g transform={at(place)}>
      <path d="M-26 0V-22H26V0Z" fill={wall} />
      <path d="M0 0V-22H26V0Z" fill={shade} />
      <path d="M-31-22H31L25-30H-25ZM-24-31H24L18-39H-18ZM-17-40H17L11-48H-11Z" fill={wall} />
      <path d="M0-22H31L25-30H0ZM0-31H24L18-39H0ZM0-40H17L11-48H0Z" fill={shade} />
      <ellipse cx="0" cy="-50" rx="9" ry="3.500" fill={wall} />
      <path d="M0-53V-61" stroke={shade} strokeWidth="2" strokeLinecap="round" />
      <path d="M-6 0V-12A6 6 0 0 1 6-12V0Z" fill="#1b1a17" fillOpacity=".42" />
    </g>
  );
}

export function Palm({ trunk = "#8f7a63", leaf = "#8fa08a", ...place }: Place & { trunk?: string; leaf?: string }) {
  return (
    <g transform={at(place)}>
      <path d="M0 0C3-20 2-40 9-58" stroke={trunk} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path
        d="M9-58C-4-70-18-67-24-56C-13-61-2-61 9-58ZM9-58C4-74-8-82-19-79C-7-75 2-68 9-58ZM9-58C12-75 25-81 35-76C23-74 15-68 9-58ZM9-58C22-68 36-63 41-51C31-57 20-60 9-58ZM9-58C1-54-6-47-7-37C-1-46 4-52 9-58ZM9-58C18-54 25-46 26-36C20-45 15-52 9-58Z"
        fill={leaf}
      />
    </g>
  );
}

export function Boat({ hull = "#6f5a48", sail = "#f1cf92", ...place }: Place & { hull?: string; sail?: string }) {
  return (
    <g transform={at(place)}>
      <path d="M-34-9C-18-3 18-3 36-13C30 3 18 6 0 6C-18 6-28 3-34-9Z" fill={hull} />
      <path d="M2-5V-52" stroke={hull} strokeWidth="2.500" />
      <path d="M5-50C22-40 25-22 22-13H5Z" fill={sail} />
      <path d="M-1-44C-13-34-17-22-16-13H-1Z" fill="#fff" />
    </g>
  );
}

export const Birds = ({ color = "#1b1a17", ...place }: Place & { color?: string }) => (
  <path
    transform={at(place)}
    d="M0 0Q4-5 8 0Q12-5 16 0M20-10Q23-14 26-10Q29-14 32-10M-10-12Q-7-16-4-12Q-1-16 2-12"
    fill="none"
    stroke={color}
    strokeWidth="1.600"
    strokeLinecap="round"
  />
);

const spokes = Array.from({ length: 16 }, (_, i) => i * 22.5);

// The wheel of the Konark Sun Temple, the same as in the logo
export const WheelShape = () => (
  <>
    <circle cx="100" cy="100" r="94" strokeWidth="7" />
    <circle cx="100" cy="100" r="80" strokeWidth="2" strokeDasharray="3 7" />
    <circle cx="100" cy="100" r="20" strokeWidth="6" />
    {spokes.map((angle, i) => (
      <line
        key={angle}
        x1="100"
        y1="78"
        x2="100"
        y2="14"
        strokeWidth={i % 2 === 0 ? 7 : 2}
        strokeLinecap="round"
        transform={`rotate(${angle} 100 100)`}
      />
    ))}
  </>
);
