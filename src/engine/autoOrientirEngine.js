import * as turf from '@turf/turf';

export const DATA_VERSION = '20261129_4';
export const METRO_AUTO_RADIUS_M = 1800; // 1.8 km walking radius for automatic metro assignment

export const DISTRICT_BY_ID = {
  1: 'Немишлянський р-н',
  2: 'Індустріальний р-н',
  3: 'Шевченківський р-н',
  4: 'Київський р-н',
  5: 'Салтівський р-н',
  6: 'Холодногірський р-н',
  7: 'Новобаварський р-н',
  8: "Основ'янський р-н",
  9: 'Слобідський р-н',
};

export const DISTRICTS = [
  'Центр',
  'Індустріальний р-н',
  'Київський р-н',
  'Немишлянський р-н',
  'Новобаварський р-н',
  "Основ'янський р-н",
  'Салтівський р-н',
  'Слобідський р-н',
  'Холодногірський р-н',
  'Шевченківський р-н',
  'Передмістя',
];

const RU_UA_ROOTS = [
  [/героев\s+труда/g, 'героїв праці'],
  [/героев\s+харькова/g, 'героїв харкова'],
  [/героев\s+сталинграда/g, 'героїв сталінграда'],
  [/дружбы\s+народов/g, 'дружби народів'],
  [/веры\s+холодной/g, 'віри холодної'],
  [/любови\s+малой/g, 'любові малої'],
  [/(?:второй|2\s*й|2\s*ої|2)\s+пятилетк[иа]?/g, 'другої пятирічки'],
  [/пятилетк/g, 'пятирічк'],
  [/50\s*(?:лет|річчя|років)/g, 'пятдесятиріччя'],
  [/60\s*(?:лет|річчя|років)/g, 'шістдесятиріччя'],
  [/(\d+)\s*лет(?=\s|$)/g, '$1 річчя'],
  [/23(?:\s*го)?\s+(?:августа|серпня)/g, '23 серпня двадцять третього серпня'],
  [/тракторостроителей/g, 'тракторобудівників'],
  [/машиностроителей/g, 'машинобудівників'],
  [/метростроителей/g, 'метробудівників'],
  [/станкостроителей/g, 'верстатобудівників'],
  [/домостроител/g, 'домобудівельн'],
  [/строителей/g, 'будівельників'],
  [/тракторостроител/g, 'тракторобудівник'],
  [/строительн/g, 'будівельн'],
  [/строител/g, 'будівельник'],
  [/гимназическ/g, 'гімназійн'],
  [/восстания/g, 'повстання'],
  [/гвардейц/g, 'гвардійц'],
  [/железнодорож/g, 'залізнич'],
  [/независимост/g, 'незалежност'],
  [/защитник/g, 'захисник'],
  [/непокоренн/g, 'нескорен'],
  [/возрожден/g, 'відроджен'],
  [/просвещен/g, 'просвіт'],
  [/побед[ыа](?=\s|$)/g, 'перемоги'],
  [/победн/g, 'переможн'],
  [/труда(?=\s|$)/g, 'праці'],
  [/целиноград/g, 'цілиноград'],
  [/белгород/g, 'білгород'],
  [/холодногор/g, 'холодногір'],
  [/(?:лысогор|лисогор)/g, 'лисогір'],
  [/высокогор/g, 'високогір'],
  [/подгорн/g, 'підгірн'],
  [/нагорн/g, 'нагірн'],
  [/красногор/g, 'червоногір'],
  [/школьн/g, 'шкільн'],
  [/светл/g, 'світл'],
  [/солнечн/g, 'сонячн'],
  [/песчан/g, 'піщан'],
  [/средн/g, 'середн'],
  [/осенн/g, 'осінн'],
  [/летн(яя|ей|юю|ий)/g, 'літн$1'],
  [/кольцев/g, 'кільцев'],
  [/северн/g, 'північн'],
  [/южн/g, 'південн'],
  [/восточн/g, 'східн'],
  [/западн/g, 'західн'],
  [/красно/g, 'червоно'],
  [/красн/g, 'червон'],
  [/октябр/g, 'жовтн'],
  [/января/g, 'січня'],
  [/февраля/g, 'лютого'],
  [/марта/g, 'березня'],
  [/апреля/g, 'квітня'],
  [/мая(?=\s|$)/g, 'травня'],
  [/июня/g, 'червня'],
  [/июля/g, 'липня'],
  [/августа/g, 'серпня'],
  [/сентября/g, 'вересня'],
  [/ноября/g, 'листопада'],
  [/декабря/g, 'грудня'],
  [/путейск/g, 'колійськ'],
  [/кузнечн/g, 'ковальськ'],
  [/больничн/g, 'лікарнян'],
  [/цветочн/g, 'квітков'],
  [/звездн/g, 'зорян'],
  [/радужн/g, 'райдужн'],
  [/весенн/g, 'веснян'],
  [/лесн(ая|ой|ое)/g, 'лісов'],
  [/полев(ая|ой|ое)/g, 'польов'],
  [/речн(ая|ой|ое)/g, 'річков'],
  [/степн(ая|ой|ое)/g, 'степов'],
  [/жилстро[йя]/g, 'житлобуд'],
  [/(^|\s)жс\s*1(?=\s|$)/g, '$1житлобуд 1'],
  [/(^|\s)жс\s*2(?=\s|$)/g, '$1житлобуд 2'],
  [/воробьев/g, 'воробйов'],
  [/бел(ый|ого|ому)/g, 'білий'],
  [/изумрудн/g, 'смарагдов'],
  [/янтарн/g, 'бурштинов'],
  [/сирен(ь|и)(?=\s|$)/g, 'бузок'],
  [/(^|\s)мира(?=\s|$)/g, '$1миру'],
];

const LAT_TO_CYR = {
  a: 'а',
  b: 'в',
  c: 'с',
  e: 'е',
  h: 'н',
  k: 'к',
  m: 'м',
  o: 'о',
  p: 'р',
  t: 'т',
  x: 'х',
  y: 'у',
  i: 'і',
};

const JK_STOP_TOKENS = new Set([
  'жк', 'жб', 'жд', 'жбк', 'км', 'кг', 'мжк', 'кжк', 'кб', 'мфк',
  'таунхаус', 'таунхауси', 'таунхаусы', 'новобудова', 'новострой', 'новостройка',
  'по', 'на', 'в', 'у', 'за', 'от', 'від',
  'вул', 'улице', 'улици', 'вулици', 'просп', 'пров', 'бр', 'вд', 'прд', 'наб', 'узв', 'мн', 'шосе',
]);

export const naturalCollator = new Intl.Collator(['uk', 'ru', 'en'], {
  numeric: true,
  sensitivity: 'base',
});

export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const x = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)));
}

export function formatDist(meters) {
  if (meters === null || meters === undefined || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${meters} м`;
  return `${(meters / 1000).toFixed(1)} км`;
}

export function formatMetroHint(m) {
  if (!m) return '';
  const walkMin = Math.max(1, Math.round(m.dist / 72));
  const travelStr =
    m.dist <= 2000
      ? `🚶 ~${formatDist(m.dist)} (~${walkMin} мин пешком)`
      : `🚌 ~${formatDist(m.dist)} (на транспорте)`;
  const parts = [travelStr];
  if (m.line) parts.push(`${m.line} линия`);
  if (m.old_name) parts.push(`колиш. ${m.old_name}`);
  return parts.join(' • ');
}

function normalizeStreetTypes(str) {
  return str
    .replace(/(^|\s)(улица|ул\.?|вулиця|вул\.?)(?=\s|$)/g, '$1вул')
    .replace(/(^|\s)(проспект|просп\.?|пр-т|пр\.?)(?=\s|$)/g, '$1просп')
    .replace(/(^|\s)(переулок|пер\.?|провулок|пров\.?)(?=\s|$)/g, '$1пров')
    .replace(/(^|\s)(бульвар|бул\.?|б-р)(?=\s|$)/g, '$1бр')
    .replace(/(^|\s)(въезд|вїзд|в-д)(?=\s|$)/g, '$1вд')
    .replace(/(^|\s)(проезд|проїзд|пр-д)(?=\s|$)/g, '$1прд')
    .replace(/(^|\s)(набережная|набережна|наб\.?)(?=\s|$)/g, '$1наб')
    .replace(/(^|\s)(спуск|узвіз|узв\.?)(?=\s|$)/g, '$1узв')
    .replace(/(^|\s)(площадь|площа|пл\.?|майдан|м-н)(?=\s|$)/g, '$1мн')
    .replace(/(^|\s)(шоссе|шосе)(?=\s|$)/g, '$1шосе')
    .replace(/(^|\s)(тупик|туп\.?)(?=\s|$)/g, '$1туп')
    .replace(/(^|\s)(аллея|алея)(?=\s|$)/g, '$1алея');
}

export function normalizePhonetic(raw) {
  if (!raw) return '';
  let s = String(raw).toLowerCase().trim();

  s = s.replace(/\S+/g, (w) =>
    /[а-яіїєґёъыэ]/.test(w)
      ? w.replace(/[abcehkmoptxyi]/g, (ch) => LAT_TO_CYR[ch] || ch)
      : w
  );

  s = s.replace(/['’`ʼ]/g, '').replace(/["«»(),;№]/g, ' ');
  s = normalizeStreetTypes(s);
  s = s.replace(/[.\-/]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/([аоуеиіїяює])\1+/g, '$1');
  s = normalizeStreetTypes(s);

  for (const [rx, rep] of RU_UA_ROOTS) {
    s = s.replace(rx, rep);
  }

  s = s
    .replace(/ционн/g, 'цийн')
    .replace(/(?:овская|евская|овська|евська|євська|івська|ївська|ьовська)(?=\s|$)/g, 'овска')
    .replace(/(?:овский|евский|овський|евський|євський|івський|ївський|ьовський)(?=\s|$)/g, 'овски')
    .replace(/(?:овское|евское|овське|евське|євське|івське|ївське|ьовське)(?=\s|$)/g, 'овске')
    .replace(/(?:овских|евских|овських|евських|євських|івських|ївських|ьовських)(?=\s|$)/g, 'овских')
    .replace(/(?:овского|евского|овського|евського|євського|івського|ївського|ьовського)(?=\s|$)/g, 'овского')
    .replace(/(?:овцев|евцев|івців|ївців)(?=\s|$)/g, 'овцив')
    .replace(/(?:ческая|чна)(?=\s|$)/g, 'чна')
    .replace(/(?:ческий|чний)(?=\s|$)/g, 'чни')
    .replace(/(?:ческое|чне)(?=\s|$)/g, 'чне')
    .replace(/(?:цкая|цька)(?=\s|$)/g, 'цка')
    .replace(/(?:цкий|цький)(?=\s|$)/g, 'цки')
    .replace(/(?:цкое|цьке)(?=\s|$)/g, 'цке')
    .replace(/(?:цкого|цького)(?=\s|$)/g, 'цкого')
    .replace(/(?:ская|ська)(?=\s|$)/g, 'ска')
    .replace(/(?:ский|ський)(?=\s|$)/g, 'ски')
    .replace(/(?:ское|ське)(?=\s|$)/g, 'ске')
    .replace(/(?:ских|ських)(?=\s|$)/g, 'ских')
    .replace(/(?:ского|ського)(?=\s|$)/g, 'ского')
    .replace(/цев(?=\s|$)/g, 'цив')
    .replace(/нко(?=\s|$)/g, 'нка')
    .replace(/([а-яіїєґ]{2,})ої(?=\s|$)/g, '$1ой')
    .replace(/([а-яіїєґ]{2,})ая(?=\s|$)/g, '$1а')
    .replace(/([а-яіїєґ]{2,})яя(?=\s|$)/g, '$1я')
    .replace(/([а-яіїєґ]{2,})(?:ое|ее|єє)(?=\s|$)/g, '$1е');

  s = s
    .replace(/ії/g, 'и')
    .replace(/[іїы]/g, 'и')
    .replace(/[єэё]/g, 'е')
    .replace(/ґ/g, 'г')
    .replace(/[ьъ]/g, '');

  s = s.replace(/([а-яa-z])\1+/g, '$1');
  return s.replace(/\s+/g, ' ').trim();
}

export function toAkanje(phoneticStr) {
  return phoneticStr
    .replace(/о/g, 'а')
    .replace(/е/g, 'и')
    .replace(/([а-яa-z])\1+/g, '$1');
}

export function editDistanceBounded(a, b, maxDist = 2) {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;

  const prev2 = new Array(lb + 1);
  const prev = new Array(lb + 1);
  const curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, prev2[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= lb; j++) {
      prev2[j] = prev[j];
      prev[j] = curr[j];
    }
  }
  return prev[lb];
}

export function normHouseKey(raw) {
  if (!raw) return '';
  let s = String(raw).toLowerCase().trim();
  s = s.replace(/корпус|корп\.?|к\./g, 'к').replace(/№/g, '');
  s = s.replace(/[abcehkmoptxyi]/g, (ch) => LAT_TO_CYR[ch] || ch);
  s = s.replace(/(\d|[а-яіїєґ])\s+к\s*(\d)/g, '$1к$2');
  return s.replace(/[\s,\-.]/g, '');
}

export function pointInPolygonRing(lon, lat, ring) {
  if (!Array.isArray(ring) || ring.length < 4) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-15) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distanceToPolygonRingM(lat, lon, ring) {
  if (!Array.isArray(ring) || ring.length < 2) return Infinity;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const px = lon * 111320 * cosLat;
  const py = lat * 111320;
  let minD2 = Infinity;
  for (let i = 0; i < ring.length - 1; i++) {
    const ax = ring[i][0] * 111320 * cosLat;
    const ay = ring[i][1] * 111320;
    const bx = ring[i + 1][0] * 111320 * cosLat;
    const by = ring[i + 1][1] * 111320;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const d2 = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.round(Math.sqrt(minD2));
}

export class AutoOrientirEngine {
  constructor() {
    this.loaded = false;
    this.loadingPromise = null;

    this.streetsData = [];
    this.streetById = new Map();
    this.housesData = {};
    this.floorsData = {};
    this.streetNormHouses = new Map();
    this.flatHouses = [];

    this.districtPolygons = null;
    this.jkList = [];
    this.jkByName = new Map();
    this.houseToJKMap = new Map();

    this.metroData = [];
    this.landmarksData = [];
    this.massifsData = [];
  }

  async init(baseUrl = '/data') {
    if (this.loaded) return this;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      const q = `?v=${DATA_VERSION}`;
      const [streets, houses, polygons, jks, metro, landmarks, massifs, floors] = await Promise.all([
        fetch(`${baseUrl}/streets.json${q}`).then((r) => r.json()),
        fetch(`${baseUrl}/houses.json${q}`).then((r) => r.json()),
        fetch(`${baseUrl}/districts.json${q}`).then((r) => r.json()),
        fetch(`${baseUrl}/complexes.json${q}`).then((r) => r.json()),
        fetch(`${baseUrl}/metro.json${q}`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`${baseUrl}/landmarks.json${q}`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`${baseUrl}/massifs.json${q}`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch(`${baseUrl}/house_floors.json${q}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      ]);

      this.floorsData = floors || {};
      this.ingestRawDatasets({ streets, houses, polygons, jks, metro, landmarks, massifs });
      this.loaded = true;
      return this;
    })();

    return this.loadingPromise;
  }

  ingestRawDatasets({ streets, houses, polygons, jks, metro, landmarks, massifs }) {
    this.housesData = houses || {};
    this.districtPolygons = polygons || {};
    this.metroData = metro || [];
    this.landmarksData = landmarks || [];

    this.massifsData = (massifs || []).map((m) => {
      const normName = normalizePhonetic(m.name);
      const normGroup = normalizePhonetic(m.group || '');
      const normAliases = (m.aliases || []).map(normalizePhonetic).filter(Boolean);
      const phoneticAll = [normName, normGroup, ...normAliases].filter(Boolean).join(' ');
      const akanjeAll = toAkanje(phoneticAll);
      return {
        ...m,
        _normName: normName,
        _akanjeName: toAkanje(normName),
        _normAliases: normAliases,
        _akanjeAliases: normAliases.map(toAkanje),
        _phoneticAll: phoneticAll,
        _akanjeAll: akanjeAll,
      };
    });

    this.flatHouses = [];
    this.streetNormHouses.clear();
    for (const [stIdStr, hMap] of Object.entries(this.housesData)) {
      const stId = Number(stIdStr);
      const nMap = new Map();
      const sortedLabels = Object.keys(hMap).sort(naturalCollator.compare);
      for (const label of sortedLabels) {
        const arr = hMap[label];
        nMap.set(normHouseKey(label), label);
        this.flatHouses.push({
          lat: arr[0],
          lon: arr[1],
          stId,
          house: label,
          distId: arr[2] || 0,
          postCode: arr[3] || 0,
        });
      }
      this.streetNormHouses.set(stId, nMap);
    }

    this.streetById.clear();
    this.streetsData = (streets || []).map((s) => {
      const typePart = s.short_type ? ` ${s.short_type}` : '';
      let display = `${s.current_name}${typePart}`;
      if (s.old_names && s.old_names.length > 0) {
        display += ` (колиш. ${s.old_names.join(', ')})`;
      }
      const houseCount = this.housesData[s.street_id]
        ? Object.keys(this.housesData[s.street_id]).length
        : 0;
      const distNames = (s.districts || []).map((id) => DISTRICT_BY_ID[id]).filter(Boolean);

      const normCurrent = normalizePhonetic(s.current_name);
      const normType = normalizePhonetic(s.short_type || s.type_name || '');
      const normOldList = (s.old_names || []).map(normalizePhonetic).filter(Boolean);
      const normAliasList = (s.aliases || []).map(normalizePhonetic).filter(Boolean);
      const combinedPhonetic = [normCurrent, normType, ...normOldList, ...normAliasList].join(' ');
      const combinedAkanje = toAkanje(combinedPhonetic);
      const akanjeWords = Array.from(
        new Set(combinedAkanje.split(' ').filter((w) => w.length >= 3))
      );

      const obj = {
        ...s,
        full: display,
        shortDisplay: `${s.current_name}${typePart}`,
        houseCount,
        distNames,
        _normCurrent: normCurrent,
        _akanjeCurrent: toAkanje(normCurrent),
        _normType: normType,
        _normOldList: normOldList,
        _akanjeOldList: normOldList.map(toAkanje),
        _normAliasList: normAliasList,
        _phoneticAll: combinedPhonetic,
        _akanjeAll: combinedAkanje,
        _akanjeWords: akanjeWords,
      };
      this.streetById.set(s.street_id, obj);
      return obj;
    });

    this.houseToJKMap.clear();
    this.jkByName.clear();
    this.jkList = (jks || []).map((jk) => {
      const normName = normalizePhonetic(jk.jk_name);
      const normAliases = (jk.aliases || []).map(normalizePhonetic).filter(Boolean);
      const normDev = normalizePhonetic(jk.developer || '');

      const boundStreetOldNames = [];
      if (Array.isArray(jk.houses)) {
        const seenSt = new Set();
        for (const [stId] of jk.houses) {
          if (seenSt.has(stId)) continue;
          seenSt.add(stId);
          const stObj = this.streetById.get(stId);
          if (stObj) {
            boundStreetOldNames.push(
              stObj.current_name,
              ...(stObj.old_names || []),
              ...(stObj.aliases || [])
            );
          }
        }
      }
      const normAddr = normalizePhonetic(
        [jk.address || '', jk.raw_address || '', ...boundStreetOldNames].join(' ')
      );
      const phoneticAll = [normName, ...normAliases, normAddr, normDev]
        .filter(Boolean)
        .join(' ');
      const akanjeAll = toAkanje(phoneticAll);
      const akanjeWords = Array.from(new Set(akanjeAll.split(' ').filter((w) => w.length >= 3)));

      const enriched = {
        ...jk,
        _normName: normName,
        _akanjeName: toAkanje(normName),
        _normAliases: normAliases,
        _akanjeAliases: normAliases.map(toAkanje),
        _normAddr: normAddr,
        _akanjeAddr: toAkanje(normAddr),
        _normDev: normDev,
        _phoneticAll: phoneticAll,
        _akanjeAll: akanjeAll,
        _akanjeWords: akanjeWords,
      };
      this.jkByName.set(jk.jk_name, enriched);
      if (Array.isArray(jk.houses)) {
        for (const [stId, hLabel] of jk.houses) {
          const key = `${stId}:${normHouseKey(hLabel)}`;
          if (!this.houseToJKMap.has(key)) this.houseToJKMap.set(key, enriched);
        }
      }
      return enriched;
    });

    this.loaded = true;
    return this;
  }

  searchStreetsRanked(query, limit = 12) {
    const qNorm = normalizePhonetic(query);
    if (!qNorm) return [];
    const tokens = qNorm.split(' ').filter(Boolean);
    if (!tokens.length) return [];

    const typeSet = new Set([
      'вул', 'просп', 'пров', 'бр', 'вд', 'прд', 'наб', 'узв', 'мн', 'шосе', 'туп', 'алея',
    ]);
    const typeTokens = tokens.filter((t) => typeSet.has(t));
    const nameTokens = tokens.filter((t) => !typeSet.has(t));

    const effectiveTokens = nameTokens.length > 0 ? nameTokens : typeTokens;
    const mainQuery = effectiveTokens.join(' ');
    const mainAkanje = toAkanje(mainQuery);
    const effectiveAkanje = effectiveTokens.map(toAkanje);

    const scored = [];
    for (const st of this.streetsData) {
      let exactMatch = true;
      for (const tk of effectiveTokens) {
        if (!st._phoneticAll.includes(tk)) {
          exactMatch = false;
          break;
        }
      }

      let akanjeMatch = false;
      if (!exactMatch) {
        akanjeMatch = true;
        for (const atk of effectiveAkanje) {
          if (!st._akanjeAll.includes(atk)) {
            akanjeMatch = false;
            break;
          }
        }
      }

      if (!exactMatch && !akanjeMatch) continue;

      let score = exactMatch ? 20 : 8;
      if (st._normCurrent === mainQuery) score += 120;
      else if (st._normCurrent.startsWith(mainQuery)) score += 90;
      else if ((' ' + st._normCurrent).includes(' ' + mainQuery)) score += 65;
      else if (st._akanjeCurrent === mainAkanje) score += 105;
      else if (st._akanjeCurrent.startsWith(mainAkanje)) score += 78;
      else if ((' ' + st._akanjeCurrent).includes(' ' + mainAkanje)) score += 55;

      for (let i = 0; i < st._normOldList.length; i++) {
        const oldN = st._normOldList[i];
        const oldA = st._akanjeOldList[i];
        if (oldN === mainQuery) {
          score = Math.max(score, 110);
          break;
        }
        if (oldN.startsWith(mainQuery)) score = Math.max(score, 85);
        else if ((' ' + oldN).includes(' ' + mainQuery)) score = Math.max(score, 60);
        else if (oldA === mainAkanje) score = Math.max(score, 95);
        else if (oldA.startsWith(mainAkanje)) score = Math.max(score, 72);
      }

      for (const al of st._normAliasList) {
        if (al === mainQuery) score = Math.max(score, 105);
        else if (al.startsWith(mainQuery)) score = Math.max(score, 78);
      }

      if (typeTokens.length > 0) {
        if (typeTokens.includes(st._normType)) score += 35;
        else score -= 15;
      }

      score += Math.min(st.houseCount, 300) / 25;
      scored.push({ st, score });
    }

    const fuzzyTokens = effectiveAkanje.filter((t) => t.length >= 4);
    if (scored.length < 3 && fuzzyTokens.length > 0) {
      const alreadyIds = new Set(scored.map((x) => x.st.street_id));
      for (const st of this.streetsData) {
        if (alreadyIds.has(st.street_id)) continue;

        let totalDist = 0;
        let ok = true;
        for (const qTk of fuzzyTokens) {
          const maxD = qTk.length >= 7 ? 2 : 1;
          let bestD = maxD + 1;
          for (const w of st._akanjeWords) {
            const target = w.length > qTk.length + 1 ? w.slice(0, qTk.length) : w;
            const d = editDistanceBounded(qTk, target, maxD);
            if (d < bestD) bestD = d;
            if (bestD === 0) break;
          }
          if (bestD > maxD) {
            ok = false;
            break;
          }
          totalDist += bestD;
        }
        if (!ok) continue;

        let fuzzyScore = 40 - totalDist * 12 + Math.min(st.houseCount, 300) / 30;
        if (typeTokens.length > 0) {
          fuzzyScore += typeTokens.includes(st._normType) ? 15 : -10;
        }
        scored.push({ st, score: fuzzyScore });
      }
    }

    scored.sort(
      (a, b) =>
        b.score - a.score || naturalCollator.compare(a.st.current_name, b.st.current_name)
    );
    return scored.slice(0, limit);
  }

  findStreetByText(rawStreet) {
    if (!rawStreet) return null;
    const trimmed = String(rawStreet).trim();
    if (trimmed.length < 2) return null;
    const lower = trimmed.toLowerCase();
    const exact = this.streetsData.find(
      (s) => s.full.toLowerCase() === lower || s.shortDisplay.toLowerCase() === lower
    );
    if (exact) return exact;
    const ranked = this.searchStreetsRanked(trimmed, 1);
    if (ranked.length && ranked[0].score >= 65) return ranked[0].st;
    return null;
  }

  parseFullAddressString(rawInput) {
    if (!rawInput || String(rawInput).trim().length < 4) return null;
    let s = String(rawInput).trim();

    s = s.replace(/\b61\d{3}\b/g, ' ');
    s = s.replace(
      /^(?:україна|украина|харківська\s+обл\.?|харьковская\s+обл\.?|м\.\s*харків|г\.\s*харьков|харків|харьков)[\s,]+/gi,
      ''
    );
    s = s.replace(/^(?:м\.\s*харків|г\.\s*харьков|харків|харьков)[\s,]+/gi, '');

    let apartment = '';
    const aptMatch = s.match(
      /(?:,|\s)+(?:кв\.?|квартира|оф\.?|офіс|офис|кімн\.?)\s*№?\s*([0-9а-яa-zіїєґ-]+)\s*$/i
    );
    if (aptMatch) {
      apartment = aptMatch[1];
      s = s.slice(0, aptMatch.index).trim();
    }

    const houseRegex =
      /^(.*?)(?:,|\s+)(?:буд\.?|будинок|дом|д\.?)?\s*№?\s*(\d+\s*(?:[-/]\s*[0-9а-яa-zіїєґ]+|[а-яa-zіїєґ])?(?:\s*,?\s*(?:корп(?:ус|\.)?|к\.?)\s*№?\s*[0-9а-яa-zіїєґ-]+)?)\s*$/i;
    const hm = s.match(houseRegex);
    if (!hm || hm[1].trim().length < 2) return null;

    const streetCandidate = hm[1]
      .replace(/[,\s]+$/, '')
      .replace(/\(([^)]*)\)/g, ' $1 ')
      .replace(/\s+/g, ' ')
      .trim();
    const houseCandidate = hm[2].trim();
    if (!houseCandidate || /^\d+$/.test(streetCandidate)) return null;

    const ranked = this.searchStreetsRanked(streetCandidate, 3);
    if (!ranked.length) return null;

    const bestStreet = ranked[0].st;
    let resolvedHouse = houseCandidate;
    const nMap = this.streetNormHouses.get(bestStreet.street_id);
    const nk = normHouseKey(houseCandidate);
    const existsInRegistry = Boolean(nMap && nMap.has(nk));
    if (existsInRegistry) {
      resolvedHouse = nMap.get(nk);
    }

    return { street: bestStreet, house: resolvedHouse, apartment, existsInRegistry };
  }

  getHouseSuggestions(streetId, query = '', limit = 35) {
    if (!streetId || !this.housesData[streetId]) return [];
    const streetHouses = this.housesData[streetId];
    const allHouses = Object.keys(streetHouses).sort(naturalCollator.compare);
    const qNorm = normHouseKey(query);

    let matches;
    if (!qNorm) {
      matches = allHouses.slice(0, limit);
    } else {
      const exact = [];
      const starts = [];
      const contains = [];
      for (const h of allHouses) {
        const hk = normHouseKey(h);
        if (hk === qNorm) exact.push(h);
        else if (hk.startsWith(qNorm)) starts.push(h);
        else if (hk.includes(qNorm)) contains.push(h);
      }
      matches = [...exact, ...starts, ...contains].slice(0, limit);
    }

    return matches.map((h) => {
      const info = streetHouses[h];
      const distName = info && info[2] ? DISTRICT_BY_ID[info[2]] : '';
      const jkMatch = this.houseToJKMap.get(`${streetId}:${normHouseKey(h)}`) || null;
      return {
        house: h,
        lat: info[0],
        lon: info[1],
        district: distName,
        postCode: info[3] || 0,
        jk: jkMatch,
      };
    });
  }

  searchJKsRanked(query = '', distFilter = '', limit = 40) {
    const qNorm = normalizePhonetic(query);
    if (!qNorm) {
      const filtered =
        distFilter && distFilter !== 'Передмістя'
          ? this.jkList.filter((j) => j.district === distFilter)
          : this.jkList;
      return filtered.slice(0, limit);
    }

    const rawTokens = qNorm.split(' ').filter(Boolean);
    const contentTokens = rawTokens.filter((t) => !JK_STOP_TOKENS.has(t));
    const effectiveTokens = contentTokens.length > 0 ? contentTokens : rawTokens;
    const mainQuery = effectiveTokens.join(' ');
    const mainAkanje = toAkanje(mainQuery);
    const effectiveAkanje = effectiveTokens.map(toAkanje);

    const tokenMatchesHaystack = (haystack, tk) => {
      if (/^\d+$/.test(tk)) {
        return new RegExp(`(?:^|\\s)${tk}(?:\\s|[а-яіїєґa-z]|$)`).test(haystack);
      }
      return haystack.includes(tk);
    };

    const scored = [];
    for (const jk of this.jkList) {
      let exactMatch = true;
      for (const tk of effectiveTokens) {
        if (!tokenMatchesHaystack(jk._phoneticAll, tk)) {
          exactMatch = false;
          break;
        }
      }
      let akanjeMatch = false;
      if (!exactMatch) {
        akanjeMatch = true;
        for (const atk of effectiveAkanje) {
          if (!tokenMatchesHaystack(jk._akanjeAll, atk)) {
            akanjeMatch = false;
            break;
          }
        }
      }
      if (!exactMatch && !akanjeMatch) continue;

      let score = exactMatch ? 45 : 30;
      if (jk._normName.includes(mainQuery)) {
        score += jk._normName.startsWith('жк ' + mainQuery) || jk._normName === mainQuery ? 110 : 80;
      } else if (jk._akanjeName.includes(mainAkanje)) {
        score += 68;
      }

      for (let i = 0; i < jk._normAliases.length; i++) {
        if (jk._normAliases[i] === mainQuery || jk._normAliases[i] === 'жк ' + mainQuery) {
          score = Math.max(score, 135);
          break;
        }
        if (jk._akanjeAliases[i].includes(mainAkanje)) {
          score = Math.max(score, 90);
        }
      }

      if (jk._akanjeAddr.includes(mainAkanje)) score += 40;
      if (distFilter && jk.district === distFilter) score += 12;
      if (jk.houses && jk.houses.length > 0) score += 4;

      scored.push({ jk, score });
    }

    const fuzzyTokens = effectiveAkanje.filter((t) => t.length >= 4);
    const shortTokens = effectiveAkanje.filter((t) => t.length < 4);
    if (scored.length < 3 && fuzzyTokens.length > 0) {
      const alreadyNames = new Set(scored.map((x) => x.jk.jk_name));
      for (const jk of this.jkList) {
        if (alreadyNames.has(jk.jk_name)) continue;
        if (shortTokens.length > 0 && shortTokens.some((st) => !jk._akanjeAll.includes(st))) continue;
        let totalDist = 0;
        let ok = true;
        for (const qTk of fuzzyTokens) {
          const maxD = qTk.length >= 7 ? 2 : 1;
          let bestD = maxD + 1;
          for (const w of jk._akanjeWords) {
            const target = w.length > qTk.length + 1 ? w.slice(0, qTk.length) : w;
            const d = editDistanceBounded(qTk, target, maxD);
            if (d < bestD) bestD = d;
            if (bestD === 0) break;
          }
          if (bestD > maxD) {
            ok = false;
            break;
          }
          totalDist += bestD;
        }
        if (!ok) continue;
        let fuzzyScore = 26 - totalDist * 8 + (jk.houses?.length ? 3 : 0);
        if (distFilter && jk.district === distFilter) fuzzyScore += 6;
        scored.push({ jk, score: fuzzyScore });
      }
    }

    scored.sort(
      (a, b) => b.score - a.score || naturalCollator.compare(a.jk.jk_name, b.jk.jk_name)
    );
    return scored.slice(0, limit).map((x) => x.jk);
  }

  searchMassifsRanked(query = '', distFilter = '', limit = 60) {
    const qNorm = normalizePhonetic(query);
    if (!qNorm) {
      const filtered = distFilter
        ? this.massifsData.filter(
            (m) => m.group === distFilter || (m.districts || []).includes(distFilter)
          )
        : this.massifsData;
      const sorted = [...filtered].sort((a, b) => {
        const aPrimary = a.group === distFilter ? 0 : 1;
        const bPrimary = b.group === distFilter ? 0 : 1;
        return aPrimary - bPrimary;
      });
      const seen = new Set();
      const out = [];
      for (const m of sorted) {
        const key = distFilter ? m.name : `${m.name}|${m.group}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(m);
        if (out.length >= limit) break;
      }
      return out;
    }

    const tokens = qNorm.split(' ').filter(Boolean);
    const mainAkanje = toAkanje(qNorm);
    const akanjeTokens = tokens.map(toAkanje);

    const scored = [];
    for (const m of this.massifsData) {
      let exact = true;
      for (const t of tokens) {
        if (!m._phoneticAll.includes(t)) {
          exact = false;
          break;
        }
      }
      let akanje = false;
      if (!exact) {
        akanje = true;
        for (const at of akanjeTokens) {
          if (!m._akanjeAll.includes(at)) {
            akanje = false;
            break;
          }
        }
      }
      if (!exact && !akanje) continue;

      let score = exact ? 40 : 25;
      if (m._normName === qNorm) score += 120;
      else if (m._normName.startsWith(qNorm)) score += 90;
      else if (m._normName.includes(qNorm)) score += 65;
      else if (m._akanjeName.includes(mainAkanje)) score += 50;

      for (let i = 0; i < m._normAliases.length; i++) {
        if (m._normAliases[i] === qNorm) {
          score = Math.max(score, 130);
          break;
        }
        if (m._akanjeAliases[i].includes(mainAkanje)) score = Math.max(score, 85);
      }

      if (distFilter && (m.group === distFilter || (m.districts || []).includes(distFilter))) {
        score += m.group === distFilter ? 25 : 15;
      }
      scored.push({ m, score });
    }

    scored.sort((a, b) => b.score - a.score || naturalCollator.compare(a.m.name, b.m.name));
    const seen = new Set();
    const out = [];
    for (const { m } of scored) {
      if (seen.has(m.name)) continue;
      seen.add(m.name);
      out.push(m);
      if (out.length >= limit) break;
    }
    return out;
  }

  findMassifByName(name) {
    if (!name) return null;
    const lower = String(name).trim().toLowerCase();
    const exact = this.massifsData.find((m) => m.name.toLowerCase() === lower);
    if (exact) return exact;
    const ranked = this.searchMassifsRanked(name, '', 1);
    return ranked[0] || null;
  }

  detectDistrictPolygon(lat, lon) {
    if (!this.districtPolygons) return null;
    const pt = turf.point([lon, lat]);
    for (const [distName, geom] of Object.entries(this.districtPolygons)) {
      if (distName === 'Центр') continue; // Official admin district first
      try {
        const poly =
          geom.type === 'MultiPolygon'
            ? turf.multiPolygon(geom.coordinates)
            : turf.polygon(geom.coordinates);
        if (turf.booleanPointInPolygon(pt, poly)) {
          return distName;
        }
      } catch (_) {
        // ignore invalid geometry
      }
    }
    if (this.districtPolygons['Центр']) {
      try {
        const geom = this.districtPolygons['Центр'];
        const poly =
          geom.type === 'MultiPolygon'
            ? turf.multiPolygon(geom.coordinates)
            : turf.polygon(geom.coordinates);
        if (turf.booleanPointInPolygon(pt, poly)) return 'Центр';
      } catch (_) {
        // ignore
      }
    }
    return null;
  }

  detectResidentialComplex(stId, houseLabel) {
    if (!stId || !houseLabel) return null;
    const nk = normHouseKey(houseLabel);
    const direct = this.houseToJKMap.get(`${stId}:${nk}`);
    if (direct) return direct;

    const stObj = this.streetById.get(stId);
    if (!stObj) return null;
    const numMatch = nk.match(/^\d+/);
    if (!numMatch) return null;

    for (const jk of this.jkList) {
      if (!jk.address) continue;
      const addrLower = ((jk.address || '') + '; ' + (jk.raw_address || '')).toLowerCase();
      const namesToCheck = [stObj.current_name, ...(stObj.old_names || [])];
      if (!namesToCheck.some((n) => n && addrLower.includes(n.toLowerCase()))) continue;

      for (const seg of addrLower.split(';')) {
        const commaIdx = seg.indexOf(',');
        if (commaIdx === -1) continue;
        const segHouseNorm = normHouseKey(seg.slice(commaIdx + 1));
        if (segHouseNorm === nk) return jk;
      }
    }
    return null;
  }

  detectMassifsForPoint(lat, lon, distName = '') {
    if (!this.massifsData.length) return [];

    const scored = [];
    for (const m of this.massifsData) {
      const hasPoly = Array.isArray(m.polygon) && m.polygon.length >= 4;
      const inside = hasPoly && pointInPolygonRing(lon, lat, m.polygon);
      const matchesDist =
        !distName ||
        distName === 'Передмістя' ||
        m.group === distName ||
        (m.districts || []).includes(distName);

      if (!inside && !matchesDist) continue;

      const centerDist = getHaversineDistance(lat, lon, m.lat, m.lon);
      const edgeDist = inside
        ? 0
        : hasPoly
          ? distanceToPolygonRingM(lat, lon, m.polygon)
          : centerDist;

      const areaKm2 = m.area_km2 || 0.8;
      let eff;
      if (inside) {
        eff = -6000 + Math.min(areaKm2, 30) * 200 + centerDist * 0.06;
      } else if (edgeDist <= 90 && areaKm2 < 4.5) {
        eff = -4950 + edgeDist * 5 + areaKm2 * 100 + centerDist * 0.06;
      } else {
        eff = edgeDist + centerDist * 0.22;
      }

      const groupBonus = matchesDist ? -15 : 150;
      scored.push({
        m,
        inside,
        dist: inside ? centerDist : edgeDist,
        edgeDist,
        eff: eff + groupBonus,
      });
    }

    scored.sort((a, b) => a.eff - b.eff);
    const seen = new Set();
    const unique = [];
    for (const item of scored) {
      if (seen.has(item.m.name)) continue;
      seen.add(item.m.name);
      unique.push({
        ...item.m,
        inside: item.inside,
        dist: item.dist,
        edgeDist: item.edgeDist,
        eff: Math.round(item.eff),
      });
      if (unique.length >= 5) break;
    }
    return unique;
  }

  computeSpatialContext(lat, lon, distName = '', activeMassifOverride = '') {
    const topMassifs = this.detectMassifsForPoint(lat, lon, distName);
    const primaryMassif = activeMassifOverride
      ? topMassifs.find((m) => m.name.toLowerCase() === activeMassifOverride.toLowerCase()) ||
        this.findMassifByName(activeMassifOverride) ||
        topMassifs[0] ||
        null
      : topMassifs[0] || null;

    // Metro within 1.8km
    const sortedMetros = this.metroData
      .map((m) => ({ ...m, dist: getHaversineDistance(lat, lon, m.lat, m.lon) }))
      .sort((a, b) => a.dist - b.dist);

    const closestMetro = sortedMetros[0] || null;
    const autoMetro =
      closestMetro && closestMetro.dist <= METRO_AUTO_RADIUS_M ? closestMetro.name : 'Нет';
    const metroHint =
      closestMetro && closestMetro.dist <= METRO_AUTO_RADIUS_M
        ? formatMetroHint(closestMetro)
        : closestMetro
          ? `В радиусе ${(METRO_AUTO_RADIUS_M / 1000).toFixed(1)} км метро нет • ближайшая ст. «${closestMetro.name}» (${formatDist(closestMetro.dist)})`
          : 'Нет данных';

    const inRadiusMetros = sortedMetros.filter((m) => m.dist <= 2000).slice(0, 3);
    const metroChips =
      inRadiusMetros.length > 0 ? inRadiusMetros : closestMetro ? [closestMetro] : [];

    // Landmarks (concrete POIs, excluding active massif name)
    const activeMassifLower = (primaryMassif?.name || '').trim().toLowerCase();
    const pois = this.landmarksData
      .filter((l) => l.type !== 'area' && l.name.toLowerCase() !== activeMassifLower)
      .map((l) => ({ ...l, dist: getHaversineDistance(lat, lon, l.lat, l.lon) }))
      .filter((l) => l.dist <= 2400)
      .sort((a, b) => a.dist - b.dist);

    const autoPicked = [];
    const pickedNames = new Set();
    const usedTypes = new Set();

    for (const p of pois) {
      if (autoPicked.length >= 3) break;
      if (pickedNames.has(p.name.toLowerCase())) continue;
      if (!usedTypes.has(p.type) || p.dist <= 180) {
        autoPicked.push(p);
        pickedNames.add(p.name.toLowerCase());
        usedTypes.add(p.type);
      }
    }

    for (const item of pois) {
      if (autoPicked.length >= 3) break;
      if (!pickedNames.has(item.name.toLowerCase())) {
        autoPicked.push(item);
        pickedNames.add(item.name.toLowerCase());
      }
    }

    const landmarkChips = [];
    const seenChip = new Set();
    for (const item of [...autoPicked, ...pois.slice(0, 8)]) {
      const k = item.name.toLowerCase();
      if (seenChip.has(k)) continue;
      seenChip.add(k);
      landmarkChips.push(item);
      if (landmarkChips.length >= 8) break;
    }

    return {
      topMassifs,
      primaryMassif,
      autoMetro,
      closestMetro,
      metroHint,
      metroChips,
      autoLandmarks: autoPicked.map((x) => x.name),
      landmarkChips,
    };
  }

  resolveStreetAndHouse(streetId, rawHouse) {
    const stObj = this.streetById.get(Number(streetId));
    if (!stObj) return null;

    const streetHouses = this.housesData[stObj.street_id];
    const nMap = this.streetNormHouses.get(stObj.street_id);
    const nk = normHouseKey(rawHouse);

    let lat;
    let lon;
    let officialDist = null;
    let postCode = 0;
    let exactHouseLabel = String(rawHouse || '').trim();
    let isApproximate = false;

    if (exactHouseLabel && streetHouses && nMap && nMap.has(nk)) {
      exactHouseLabel = nMap.get(nk);
      const arr = streetHouses[exactHouseLabel];
      lat = arr[0];
      lon = arr[1];
      officialDist = arr[2] ? DISTRICT_BY_ID[arr[2]] : null;
      postCode = arr[3] || 0;
    } else {
      isApproximate = true;
      if (streetHouses && Object.keys(streetHouses).length > 0) {
        const vals = Object.values(streetHouses);
        const mid = vals[Math.floor(vals.length / 2)];
        lat = mid[0];
        lon = mid[1];
        officialDist = mid[2] ? DISTRICT_BY_ID[mid[2]] : null;
        postCode = mid[3] || 0;
      } else if (stObj.map_bounds && stObj.map_bounds.top_lat) {
        lat = (stObj.map_bounds.top_lat + stObj.map_bounds.bottom_lat) / 2;
        lon = (stObj.map_bounds.top_lon + stObj.map_bounds.bottom_lon) / 2;
        officialDist = stObj.districts?.[0] ? DISTRICT_BY_ID[stObj.districts[0]] : null;
      } else {
        return null;
      }
    }

    const detectedDist = officialDist || this.detectDistrictPolygon(lat, lon) || '';
    const jkObj =
      !isApproximate && exactHouseLabel
        ? this.detectResidentialComplex(stObj.street_id, exactHouseLabel)
        : null;
    const finalDist = (jkObj && jkObj.district) || detectedDist;
    const spatial = this.computeSpatialContext(lat, lon, finalDist);

    return {
      street: stObj,
      house: exactHouseLabel,
      lat,
      lon,
      postCode,
      isApproximate,
      totalFloors: isApproximate
        ? null
        : this.floorsData[String(stObj.street_id)]?.[exactHouseLabel] ?? null,
      district: finalDist,
      jk: jkObj,
      ...spatial,
    };
  }

  reverseGeocode(lat, lon) {
    let best = null;
    let bestDist = 130;

    for (let i = 0; i < this.flatHouses.length; i++) {
      const h = this.flatHouses[i];
      if (Math.abs(h.lat - lat) > 0.0014 || Math.abs(h.lon - lon) > 0.002) continue;
      const d = getHaversineDistance(lat, lon, h.lat, h.lon);
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }

    if (best) {
      return this.resolveStreetAndHouse(best.stId, best.house);
    }

    const polyDist = this.detectDistrictPolygon(lat, lon) || 'Передмістя';
    const spatial = this.computeSpatialContext(lat, lon, polyDist);
    return {
      street: null,
      house: '',
      lat,
      lon,
      postCode: 0,
      isApproximate: true,
      district: polyDist,
      jk: null,
      ...spatial,
    };
  }
}

export const autoOrientirEngine = new AutoOrientirEngine();
