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
  bookings: {
    title: 'Tempahan',
    empty: 'Tiada tempahan lagi.',
    copy: 'Salin',
    copied: 'Disalin',
    ref: 'Rujukan',
    openLink: 'Buka pautan',
    kinds: {
      penerbangan: 'Penerbangan',
      'kereta-api': 'Kereta Api',
      hotel: 'Hotel',
      tiket: 'Tiket',
      lain: 'Lain-lain',
    },
  },
  emergency: {
    title: 'Kecemasan',
    builtin: 'Nombor kecemasan China',
    police: 'Polis',
    fire: 'Bomba',
    ambulance: 'Ambulans',
    empty: 'Tiada kenalan kecemasan lagi.',
    kinds: {
      hotel: 'Hotel',
      kedutaan: 'Kedutaan',
      perkhidmatan: 'Perkhidmatan',
    },
  },
  budget: {
    title: 'Bajet',
    total: 'Jumlah dibelanjakan',
    live: 'Kadar hari ini',
    cache: 'Kadar tersimpan ({date})',
    balances: 'Baki setiap orang',
    owed: 'Akan terima',
    owes: 'Perlu bayar',
    settle: 'Penyelesaian',
    pays: 'bayar',
    expenses: 'Senarai perbelanjaan',
    empty: 'Tiada perbelanjaan lagi.',
  },
  offline: {
    banner: 'Kemas kini terakhir:',
  },
  lists: {
    title: 'Senarai',
    checklist: 'Senarai Semak',
    packing: 'Senarai Barang',
    ungrouped: 'Lain-lain',
    deviceOnly: 'Tanda semak disimpan di telefon anda sahaja.',
    emptyChecklist: 'Tiada senarai semak lagi.',
    emptyPacking: 'Tiada senarai barang lagi.',
  },
} as const;

export const fill = (template: string, vars: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
