export function makeTranslator(pairs: [string, string][]) {
  const sorted = [...pairs].sort(([left], [right]) => right.length - left.length);
  const values = new Map(sorted);
  const pattern = new RegExp(
    sorted.map(([source]) => source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
    "g"
  );
  return (value: string) => sorted.length ? value.replace(pattern, (match) => values.get(match) ?? match) : value;
}
