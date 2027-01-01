export const CODE_LENGTH = 4;

/** The code in what someone typed or pasted: the code itself, or the whole invite with its link. */
export function readCode(text: string): string {
  const link = text.match(/join\/([a-z0-9]{4})\b/i);
  return (link ? link[1] : text.replace(/[^a-z0-9]/gi, '').slice(0, CODE_LENGTH)).toUpperCase();
}
