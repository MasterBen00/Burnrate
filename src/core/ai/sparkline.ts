/**
 * ASCII sparkline. Maps a series of numeric values to a string of 8-level bar characters.
 * Deterministic, no clock, no random.
 */
const BARS = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];

export function sparkline(values: readonly number[]): string {
  if (values.length === 0) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return BARS[3]!.repeat(values.length);
  const span = max - min;
  return values
    .map((v) => {
      const ratio = (v - min) / span;
      const idx = Math.min(BARS.length - 1, Math.floor(ratio * BARS.length));
      return BARS[idx]!;
    })
    .join('');
}
