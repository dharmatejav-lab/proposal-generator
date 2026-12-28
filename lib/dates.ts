const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";

// 15 March 2010 · March 15, 2010 · 2010-03-15 · 15/03/2010 (day first)
const FULL_DATE = new RegExp(
  `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH},?\\s+(\\d{4})\\b` +
    `|\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b` +
    `|\\b(\\d{4})-(\\d{1,2})-(\\d{1,2})\\b` +
    `|\\b(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4})\\b`,
  "gi",
);

const month = (name: string) => MONTHS.indexOf(name.toLowerCase());
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Complete dates in the text that are before today. */
export function pastDates(text: string, today = new Date()): string[] {
  return [...text.matchAll(FULL_DATE)]
    .filter((m) => {
      const [y, mo, d] = m[1]
        ? [+m[3], month(m[2]), +m[1]]
        : m[4]
          ? [+m[6], month(m[4]), +m[5]]
          : m[7]
            ? [+m[7], +m[8] - 1, +m[9]]
            : [+m[12], +m[11] - 1, +m[10]];
      return new Date(y, mo, d) < startOfDay(today);
    })
    .map((m) => m[0]);
}

/** For the deadline field, where a bare "2010" or "March 2010" is also in the past. */
export function isPastDeadline(text: string, today = new Date()): boolean {
  if (pastDates(text, today).length) return true;
  if (new RegExp(FULL_DATE.source, "i").test(text)) return false;
  const year = text.match(/\b(?:19|20)\d{2}\b/);
  if (!year) return false;
  if (+year[0] !== today.getFullYear()) return +year[0] < today.getFullYear();
  const named = text.match(new RegExp(`\\b${MONTH}`, "i"));
  return !!named && month(named[1]) < today.getMonth();
}
