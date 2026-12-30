// "Jagannath  Temple" and "jaganath temple" become the same text
const simplify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/(.)\1+/gu, "$1")
    .trim();

// Only the hard sounds: "ramchandi" and "ramachandi" both become "rmcnd", "mukteswar" and "mukteshwar" become "mktswr"
const sound = (word: string) => word.replace(/[aeiouyh]/g, "").replace(/(.)\1+/g, "$1");

export const isSameName = (a: string, b: string) => simplify(a) === simplify(b);

// True when every word of the search is in the text, in any order: "temple konark" finds "Konark Sun Temple".
// A word that only sounds the same counts too, so another spelling still finds the place we already have.
export function matches(text: string, search: string) {
  const simple = simplify(text);
  const sounds = simple.split(" ").map(sound);
  return simplify(search)
    .split(" ")
    .every((word) => {
      const heard = sound(word);
      return simple.includes(word) || (heard.length >= 3 && sounds.some((other) => other.startsWith(heard)));
    });
}
