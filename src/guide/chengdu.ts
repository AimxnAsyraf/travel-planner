import type { GuideEntry, GuideSource, Trip } from '../model/types';

/**
 * Halal food and places to visit in Chengdu, gathered from the web on 2026-12-20.
 * Each entry names its source and the date that source gives (published, updated
 * or checked); a source that shows no date carries the date it was read instead.
 * Addresses and hours change: the page tells travellers to confirm on arrival.
 */
const city = { city: 'Chengdu', cityZh: '成都' };

const HALALCHINA: GuideSource = {
  label: 'Halal China Trips',
  url: 'https://halalchinatrips.com/travel-guide/halal-food-planning/halal-food-chengdu/',
  date: 'dikemas kini 10 Nov 2026',
};
const DRAGON: GuideSource = {
  label: 'China Dragon Tours',
  url: 'https://www.chinadragontours.com/top-muslim-halal-food-and-restaurants-in-chengdu.html',
  date: 'tiada tarikh; dirujuk 20 Dis 2026',
};
const CHOPMARK: GuideSource = {
  label: 'Chopmark China',
  url: 'https://chopmarkchina.com/chengdu/',
  date: 'disemak 9 Nov 2026, diubah 18 Nov 2026',
};

export const CHENGDU_GUIDE: GuideEntry[] = [
  {
    id: 'masjid-huangcheng', kind: 'masjid',
    place: { name: 'Masjid Huangcheng', nameZh: '成都皇城清真寺', ...city },
    note: 'Masjid terbesar di Sichuan (Sunni). No. 2 Xiaohe Street, Qingyang — jalan kaki ke barat dari stesen metro Tianfu Square. Kawasan restoran halal utama Chengdu ada di sekelilingnya.',
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Chengdu_Huangcheng_Mosque', date: 'disunting 27 Nov 2026' },
  },
  {
    id: 'tianfanglou', kind: 'halal',
    place: { name: 'Tianfanglou', nameZh: '天方楼大饭店', ...city },
    note: 'Masakan Sichuan halal di tingkat bawah Masjid Huangcheng. Cuba: kambing panggang (lamb chops), kambing jintan (cumin lamb). Nombor jalan berbeza antara sumber — telefon dahulu.',
    source: HALALCHINA,
  },
  {
    id: 'huangchengba-wenshu', kind: 'halal',
    place: { name: 'Huangchengba Halal (cawangan Wenshuyuan)', nameZh: '皇城坝清真馆（文殊院店）', addressZh: '成都市青羊区文殊院街26号', ...city },
    note: 'Dekat Wenshu Monastery. Hidangan Sichuan tradisional dan snek halal.',
    source: HALALCHINA,
  },
  {
    id: 'huitangchun', kind: 'halal',
    place: { name: 'Huitangchun', nameZh: '回堂春（皇城坝老店）', addressZh: '成都市青羊区金河路（原金家坝街）5号附3号', ...city },
    note: 'Stew dan pastri berlapis gaya Hui.',
    source: HALALCHINA,
  },
  {
    id: 'huangcheng-hotpot', kind: 'halal',
    place: { name: 'Huangcheng Muslim Hotpot', nameZh: '皇城清真火锅', ...city },
    note: 'Steamboat halal. Pesan periuk 鸳鸯 (yuan yang): satu pedas mala, satu tidak pedas.',
    source: HALALCHINA,
  },
  {
    id: 'eshixiang', kind: 'halal',
    place: { name: 'Eshi Xiang — Masakan Hui Chengdu', nameZh: '清真·鹅市巷·成都回民菜', addressZh: '小河街8号', ...city },
    note: 'Dekat masjid. Cuba: daging lembu masak dua kali dengan guokui, daging stim tepung beras, mapo tofu daging lembu.',
    source: DRAGON,
  },
  {
    id: 'chuanyuanli', kind: 'halal',
    place: { name: 'Chuanyuanli — Bistro Muslim Sichuan', nameZh: '川院里·清真川小馆', ...city },
    note: 'Dekat Kuanzhai Alley (No. 72 Shangtong Ren Road). Cuba: dan dan noodles, mi sup daging lembu.',
    source: DRAGON,
  },
  {
    id: 'yajun', kind: 'halal',
    place: { name: 'Yajun — Chunxi Road', nameZh: '清真·雅君中国菜', addressZh: '蜀都大厦东楼1层', ...city },
    note: 'Dekat Chunxi Road. Cuba: kambing "hand-grabbed", tusuk rusuk lembu bakar arang, yogurt Qinghai.',
    source: DRAGON,
  },
  {
    id: 'panda', kind: 'tempat',
    place: { name: 'Pusat Pembiakan Panda Gergasi Chengdu', nameZh: '成都大熊猫繁育研究基地', ...city },
    note: 'CNY 55 dewasa. Tempah nama sebenar dalam talian (hingga 14 hari awal) — kuota cepat habis; bawa pasport asal. Nov–Feb: masuk 08:00–16:30. Datang awal; peruntuk 3–4 jam.',
    source: CHOPMARK,
  },
  {
    id: 'wuhou', kind: 'tempat',
    place: { name: 'Wuhou Shrine', nameZh: '武侯祠', ...city },
    note: 'CNY 50. 09:00–18:00, masuk terakhir 17:00. Tempah guna pasport; bayar WeChat/Alipay sahaja. Sambung ke Jinli sebelah.',
    source: CHOPMARK,
  },
  {
    id: 'jinli', kind: 'tempat',
    place: { name: 'Jinli Ancient Street', nameZh: '锦里古街', ...city },
    note: 'Percuma, buka sepanjang hari. Paling meriah waktu malam.',
    source: CHOPMARK,
  },
  {
    id: 'kuanzhai', kind: 'tempat',
    place: { name: 'Kuanzhai Alley', nameZh: '宽窄巷子', ...city },
    note: 'Percuma, buka 24 jam. Metro Laluan 4 ke stesen Kuanzhaixiangzi. Peruntuk 1–2 jam.',
    source: CHOPMARK,
  },
  {
    id: 'peoples-park', kind: 'tempat',
    place: { name: "People's Park", nameZh: '人民公园', ...city },
    note: 'Percuma. Rumah teh berusia seabad di dalam taman. Guna Exit A stesen People\'s Park.',
    source: CHOPMARK,
  },
  {
    id: 'dufu', kind: 'tempat',
    place: { name: 'Du Fu Thatched Cottage', nameZh: '杜甫草堂', ...city },
    note: 'CNY 50. 09:00–18:00, masuk terakhir 17:00. Peruntuk 1.5–2 jam.',
    source: CHOPMARK,
  },
  {
    id: 'chunxi', kind: 'tempat',
    place: { name: 'Chunxi Road & Taikoo Li', nameZh: '春熙路 太古里', ...city },
    note: 'Jalan membeli-belah utama di tengah bandar.',
    source: CHOPMARK,
  },
  {
    id: 'jinsha', kind: 'tempat',
    place: { name: 'Jinsha Site Museum — DITUTUP', nameZh: '金沙遗址博物馆', ...city },
    note: 'Ditutup kepada pelawat 5 Dis 2025 hingga 30 Apr 2027 — jangan masukkan dalam jadual.',
    source: CHOPMARK,
  },
  {
    id: 'leshan', kind: 'luar',
    place: { name: 'Leshan Giant Buddha', nameZh: '乐山大佛', city: 'Leshan', cityZh: '乐山' },
    note: 'Patung Buddha batu 71 meter. Kereta api terpantas dari Chengdu: 41 minit.',
    source: CHOPMARK,
  },
  {
    id: 'qingcheng', kind: 'luar',
    place: { name: 'Mount Qingcheng (gunung depan)', nameZh: '青城山', city: 'Dujiangyan', cityZh: '都江堰' },
    note: 'CNY 90. Semua pelawat wajib tempah dalam talian dengan nama sebenar.',
    source: CHOPMARK,
  },
];

const inChengdu = (trip: Trip) => trip.stops.some((s) => s.cityZh === '成都' || s.city.toLowerCase() === 'chengdu');

/** The trip's own guide once it has been edited; until then the built-in Chengdu guide, when the trip stops there. */
export const guideFor = (trip: Trip): GuideEntry[] => trip.guide ?? (inChengdu(trip) ? CHENGDU_GUIDE : []);
