export const ms = {
  noChineseName: 'Tiada nama Cina — tunjuk alamat kepada pemandu',
  empty: 'Belum ada jadual diterbitkan. Buka pautan ini dengan sambungan internet sekali.',
  comingSoon: 'Akan datang',
  nav: {
    label: 'Navigasi utama',
    trip: 'Perjalanan',
    bookings: 'Tempahan',
    budget: 'Bajet',
    lists: 'Senarai',
    emergency: 'Kecemasan',
  },
  overview: {
    title: 'Gambaran Perjalanan',
    items: (n: number) => `${n} aktiviti`,
  },
  day: {
    openAmap: 'Buka di Amap',
    taxi: 'Kad Teksi',
    viewBooking: 'Lihat tempahan',
    notFound: 'Hari atau aktiviti tidak ditemui.',
    back: 'Kembali',
  },
  taxi: {
    back: 'Kembali ke hari',
  },
  offline: {
    banner: 'Kemas kini terakhir:',
  },
} as const;
