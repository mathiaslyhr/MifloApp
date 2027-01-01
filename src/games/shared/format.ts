/** Small text helpers shared by the games. */

/** "Anna", "Anna and Bo", "Anna, Bo and Carla" — the and-word is localized. */
export function nameList(names: string[], andWord: string): string {
  if (names.length <= 1) {
    return names[0] ?? '';
  }
  return `${names.slice(0, -1).join(', ')} ${andWord} ${names[names.length - 1]}`;
}

/** A chess clock: `M:SS`, rounded up so it only reads 0:00 when time is out. */
export function clockLabel(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${`${s}`.padStart(2, '0')}`;
}
