import type { ItemKind } from '../model/types';

const common = { class: 'icon', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'aria-hidden': true } as const;

export function KindIcon({ kind }: { kind: ItemKind }) {
  switch (kind) {
    case 'aktiviti': // opera mask
      return <svg {...common}><path d="M4 5c5-2 11-2 16 0v6c0 5-4 9-8 9s-8-4-8-9z" /><path d="M8 10l2 1M16 10l-2 1M9 15c2 1.5 4 1.5 6 0" /></svg>;
    case 'makan': // bowl
      return <svg {...common}><path d="M3 11h18c0 5-4 8-9 8s-9-3-9-8z" /><path d="M8 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4" /></svg>;
    case 'pengangkutan': // train
      return <svg {...common}><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M8 21l2-4M16 21l-2-4" /></svg>;
    case 'penginapan': // bed
      return <svg {...common}><path d="M3 18V6M3 14h18v4M21 14v-3a3 3 0 00-3-3h-8v6" /></svg>;
  }
}

export function Panda() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <circle cx="7" cy="7" r="4" fill="#1F1A17" />
      <circle cx="25" cy="7" r="4" fill="#1F1A17" />
      <circle cx="16" cy="17" r="12" fill="#fff" />
      <ellipse cx="11" cy="16" rx="3" ry="4" fill="#1F1A17" transform="rotate(20 11 16)" />
      <ellipse cx="21" cy="16" rx="3" ry="4" fill="#1F1A17" transform="rotate(-20 21 16)" />
      <circle cx="16" cy="21" r="1.8" fill="#1F1A17" />
    </svg>
  );
}
