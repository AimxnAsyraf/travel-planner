export type TravellerId = string;
export interface Traveller { id: TravellerId; name: string }
export interface Place { name: string; nameZh?: string; addressZh?: string; city: string; cityZh?: string; lng?: number; lat?: number }
export type ItemKind = 'aktiviti' | 'makan' | 'pengangkutan' | 'penginapan';
export interface Item { id: string; time?: string /* "HH:MM" */; endTime?: string; kind: ItemKind; title: string; place?: Place; notes?: string; bookingId?: string }
export interface Stop { id: string; city: string; cityZh?: string; from: string; to: string /* ISO dates, inclusive */ }
export interface Day { date: string; stopId: string; items: Item[] }
export type BookingKind = 'penerbangan' | 'hotel' | 'kereta-api' | 'tiket' | 'lain';
export interface Booking { id: string; kind: BookingKind; title: string; ref?: string; at?: string /* ISO datetime */; place?: Place; url?: string; notes?: string }
export interface Expense { id: string; date: string; title: string; amountFen: number; paidBy: TravellerId }
export interface ListItem { id: string; text: string; group?: string }
export type EmergencyKind = 'hotel' | 'kedutaan' | 'perkhidmatan' | 'personal';
export interface EmergencyContact { id: string; kind: EmergencyKind; label: string; phone: string; address?: string }
export interface Trip {
  version: number; publishedAt: string; title: string;
  travellers: Traveller[]; stops: Stop[]; days: Day[]; bookings: Booking[];
  expenses: Expense[]; checklist: ListItem[]; packing: ListItem[]; emergency: EmergencyContact[];
}
