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

const line = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true } as const;

export function Chevron() {
  return <svg {...line} class="chevron"><path d="M9 6l6 6-6 6" /></svg>;
}

export function Pencil() {
  return <svg {...line} class="icon-sm"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>;
}

export function BackArrow() {
  return <svg {...line} class="icon-sm"><path d="M15 6l-6 6 6 6" /></svg>;
}

export type NavIconName = 'trip' | 'bookings' | 'budget' | 'lists' | 'emergency';

export function NavIcon({ name }: { name: NavIconName }) {
  switch (name) {
    case 'trip': // folded map
      return <svg {...line} class="nav-icon"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" /><path d="M9 3v15M15 6v15" /></svg>;
    case 'bookings': // ticket
      return <svg {...line} class="nav-icon"><path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z" /><path d="M14 6v12" stroke-dasharray="2 2" /></svg>;
    case 'budget': // coin
      return <svg {...line} class="nav-icon"><circle cx="12" cy="12" r="9" /><path d="M8.5 8l3.5 4 3.5-4M12 12v6M9 13.5h6M9 16h6" /></svg>;
    case 'lists': // checklist
      return <svg {...line} class="nav-icon"><path d="M10 6h10M10 12h10M10 18h10M4 6l1.2 1.2L7.5 5M4 12l1.2 1.2 2.3-2.2M4 18l1.2 1.2 2.3-2.2" /></svg>;
    case 'emergency': // warning
      return <svg {...line} class="nav-icon"><path d="M12 3.5l9.5 16.5h-19z" /><path d="M12 10v4.5M12 17.2v.3" /></svg>;
  }
}
