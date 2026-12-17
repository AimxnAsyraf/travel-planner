/** Parse a CNY amount typed as text ("12.50") into integer fen, or null if invalid or not > 0. */
export function parseCnyToFen(text: string): number | null {
  const t = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const [yuan, frac = ''] = t.split('.');
  const fen = Number(yuan) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(fen) && fen > 0 ? fen : null;
}

/** Integer fen to an editable "12.50" string. */
export function fenToText(fen: number): string {
  return `${Math.floor(fen / 100)}.${String(fen % 100).padStart(2, '0')}`;
}
