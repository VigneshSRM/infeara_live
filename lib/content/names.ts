// A page's name in the middle of a sentence. Import-free, so the unit tests can load it as it is.

/** Words that are not all capitals but are still written the way their owners write them. */
const KEEP_AS_WRITTEN = new Set(["DevOps"]);

/**
 * A service name for the middle of a sentence: "Managed IT" becomes "managed IT" and "Cloud AI & Data
 * Services" becomes "cloud AI & data services". Plain toLowerCase() made the acronyms into words,
 * so a button read "Talk to us about managed it." A word written entirely in capitals (IT, AI, LLM,
 * MSP) keeps them, with or without brackets; every other word is lower-cased.
 */
export function lowerName(name: string): string {
  return name
    .split(/(\s+)/)
    .map((part) => {
      const letters = part.replace(/[^A-Za-z]/g, "");
      if (letters.length === 0) return part;
      if (letters.length >= 2 && letters === letters.toUpperCase()) return part;
      if (KEEP_AS_WRITTEN.has(letters)) return part;
      return part.toLowerCase();
    })
    .join("");
}
