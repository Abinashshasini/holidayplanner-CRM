// Soft colours for small icon tiles. Full class names, because Tailwind reads them from the code.
export const tones = {
  plain: "bg-band text-ink",
  late: "bg-late-soft text-late",
  mist: "bg-mist-soft text-mist-ink",
  sand: "bg-sand-soft text-sand-ink",
  leaf: "bg-leaf-soft text-leaf-ink",
} as const;

export type Tone = keyof typeof tones;
