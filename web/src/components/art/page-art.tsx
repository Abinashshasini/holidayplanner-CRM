import { Birds, Boat } from "./shapes";

// For a list with nothing in it yet
export const EmptyArt = ({ className = "" }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 200 110" className={className}>
    <circle cx="142" cy="36" r="17" fill="#f2b872" />
    <Birds x={66} y={30} color="#8f887c" />
    <path
      d="M20 84Q35 78 50 84T80 84T110 84T140 84T170 84T200 84"
      fill="none"
      stroke="#c8641e"
      strokeOpacity=".4"
      strokeWidth="2.500"
      strokeLinecap="round"
    />
    <Boat x={98} y={84} scale={1.05} />
    <path d="M6 98Q21 92 36 98T66 98T96 98T126 98T156 98T186 98" fill="none" stroke="#c8641e" strokeWidth="2.500" strokeLinecap="round" />
  </svg>
);
