import type { Trip } from './types';

export const sampleTrip: Trip = {
  version: 1,
  publishedAt: '2026-12-16T10:00:00Z',
  title: 'Chengdu & Chongqing',
  travellers: [
    { id: 't1', name: 'Aiman' },
    { id: 't2', name: 'Balqis' },
    { id: 't3', name: 'Chong' },
    { id: 't4', name: 'Dewi' },
    { id: 't5', name: 'Emir' },
  ],
  stops: [
    { id: 's1', city: 'Chengdu', cityZh: '成都', from: '2027-01-10', to: '2027-01-12' },
    { id: 's2', city: 'Chongqing', cityZh: '重庆', from: '2027-01-13', to: '2027-01-14' },
  ],
  days: [
    {
      date: '2027-01-10',
      stopId: 's1',
      items: [
        {
          id: 'i1',
          time: '14:00',
          kind: 'penginapan',
          title: 'Daftar masuk hotel',
          bookingId: 'b1',
          place: { name: 'Chengdu Hotel', nameZh: '成都酒店', addressZh: '成都市锦江区春熙路1号', city: 'Chengdu', cityZh: '成都', lng: 104.0817, lat: 30.6571 },
        },
        {
          id: 'i2',
          time: '18:30',
          kind: 'makan',
          title: 'Makan malam hotpot',
          // Deliberately no coordinates and no nameZh: exercises the fallback paths.
          place: { name: 'Local hotpot place', city: 'Chengdu' },
        },
      ],
    },
    {
      date: '2027-01-11',
      stopId: 's1',
      items: [{ id: 'i3', time: '09:00', endTime: '12:00', kind: 'aktiviti', title: 'Pusat Penyelidikan Panda' }],
    },
    {
      date: '2027-01-13',
      stopId: 's2',
      items: [{ id: 'i4', time: '10:00', kind: 'pengangkutan', title: 'Kereta api ke Chongqing' }],
    },
  ],
  bookings: [
    { id: 'b1', kind: 'hotel', title: 'Chengdu Hotel', ref: 'ABC123', at: '2027-01-10T14:00:00+08:00' },
  ],
  expenses: [
    { id: 'x1', date: '2027-01-10', title: 'Makan malam', amountFen: 25000, paidBy: 't1' },
    { id: 'x2', date: '2027-01-11', title: 'Tiket panda', amountFen: 10001, paidBy: 't2' },
  ],
  checklist: [{ id: 'c1', text: 'Pasang eSIM' }],
  packing: [{ id: 'p1', text: 'Pasport', group: 'Dokumen' }],
  emergency: [{ id: 'e1', kind: 'hotel', label: 'Resepsi hotel', phone: '+86 28 0000 0000' }],
};
