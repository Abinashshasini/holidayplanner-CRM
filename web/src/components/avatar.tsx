const colors = [
  "bg-mist-soft text-mist-ink",
  "bg-sand-soft text-sand-ink",
  "bg-primary-soft text-primary-dark",
  "bg-leaf-soft text-leaf-ink",
  "bg-line text-ink",
];

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  return letters
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();
};

// The same name always gets the same colour, so people are easy to spot in a list
const colorOf = (name: string) => colors[[...name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % colors.length];

export const Avatar = ({ name, size = "size-9 text-xs" }: { name: string; size?: string }) => (
  <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-medium ${size} ${colorOf(name)}`}>
    {initials(name)}
  </span>
);
