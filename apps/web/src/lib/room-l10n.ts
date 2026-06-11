/**
 * Room-data localization. Room labels/keywords are stored in English (parsed
 * from the source SVG floor plans); this module renders them in Ukrainian when
 * the UI locale is `uk`, and maps Ukrainian search queries onto the English
 * search haystack so search works in both languages.
 */

/** Label stems as stored in the DB -> Ukrainian. Numeric suffixes survive. */
const LABEL_UK: Record<string, string> = {
  laboratory: 'Лабораторія',
  canteen: 'Їдальня',
  'leisure center': 'Зона відпочинку',
  'open space': 'Опенспейс',
  'print room': 'Кімната друку',
  'storage room': 'Складське приміщення',
  "men's restroom": 'Чоловічий туалет',
  "women's restroom": 'Жіночий туалет',
  'unisex restroom': 'Спільний туалет',
  restroom: 'Туалет',
};

/** Keyword tokens -> Ukrainian (for the room-details keyword chips). */
const KEYWORD_UK: Record<string, string> = {
  lab: 'лабораторія',
  laboratory: 'лабораторія',
  research: 'дослідження',
  science: 'наука',
  canteen: 'їдальня',
  dining: 'обід',
  dinner: 'вечеря',
  lunch: 'обід',
  eat: 'їжа',
  food: 'їжа',
  restaurant: 'ресторан',
  restroom: 'туалет',
  bathroom: 'вбиральня',
  toilet: 'туалет',
  wc: 'вбиральня',
  men: 'чоловічий',
  male: 'чоловічий',
  women: 'жіночий',
  female: 'жіночий',
  unisex: 'спільний',
  accessible: 'доступний',
  print: 'друк',
  printer: 'принтер',
  copy: 'копіювання',
  scan: 'сканування',
  storage: 'склад',
  store: 'склад',
  warehouse: 'склад',
  supplies: 'припаси',
  equipment: 'обладнання',
  leisure: 'відпочинок',
  lounge: 'лаунж',
  rest: 'відпочинок',
  break: 'перерва',
  recreation: 'відпочинок',
  open: 'відкритий',
  space: 'простір',
  work: 'робота',
  office: 'офіс',
  meeting: 'зустріч',
  collaboration: 'співпраця',
  study: 'навчання',
  student: 'студент',
};

/**
 * Ukrainian query stems -> English search terms. Matched by prefix so
 * inflected forms («лабораторії», «їдальні», «туалету») work too.
 * Ordered longest-first at build time to prefer specific stems.
 */
const QUERY_STEMS_UK_EN: Array<[string, string]> = [
  ['лаборатор', 'laboratory'],
  ['лаба', 'lab'],
  ['їдальн', 'canteen'],
  ['столов', 'canteen'],
  ['ресторан', 'restaurant'],
  ['туалет', 'restroom'],
  ['вбиральн', 'restroom'],
  ['санвузол', 'restroom'],
  ['санвузл', 'restroom'],
  ['жіноч', 'women'],
  ['чоловіч', 'men'],
  ['спільн', 'unisex'],
  ['склад', 'storage'],
  ['комор', 'storage'],
  ['друк', 'print'],
  ['принтер', 'printer'],
  ['копі', 'copy'],
  ['сканер', 'scan'],
  ['сканув', 'scan'],
  ['відпочин', 'leisure'],
  ['лаунж', 'lounge'],
  ['рекреац', 'recreation'],
  ['опенспейс', 'open space'],
  ['опен-спейс', 'open space'],
  ['офіс', 'office'],
  ['робоч', 'work'],
  ['зустріч', 'meeting'],
  ['навчанн', 'study'],
  ['наук', 'science'],
  ['дослідж', 'research'],
].sort((a, b) => b[0].length - a[0].length) as Array<[string, string]>;

/** Localize a stored room label for the given UI locale. */
export function localizeRoomLabel(label: string | null | undefined, locale: string): string | null {
  if (label == null) return null;
  if (!locale.startsWith('uk')) return label;

  // Split off a trailing room number ("Laboratory 125A" -> stem + " 125A").
  const match = label.match(/^(.*?)[\s]*([0-9]+[A-Za-z]?)?$/);
  const stem = (match?.[1] ?? label).trim().toLowerCase();
  const suffix = match?.[2] ?? '';
  const translated = LABEL_UK[stem];
  if (!translated) return label;
  return suffix ? `${translated} ${suffix}` : translated;
}

/** Localize a keyword token for the given UI locale. */
export function localizeKeyword(keyword: string, locale: string): string {
  if (!locale.startsWith('uk')) return keyword;
  return KEYWORD_UK[keyword.trim().toLowerCase()] ?? keyword;
}

/**
 * Map Ukrainian query tokens to English search terms (the backend haystack is
 * English). English/numeric tokens pass through untouched, so the mapping is
 * safe to apply for every locale.
 */
export function translateQueryForSearch(query: string): string {
  return query
    .split(/\s+/)
    .map((token) => {
      const lower = token.toLowerCase();
      if (!/[а-щьюяґєії]/i.test(lower)) return token;
      const hit = QUERY_STEMS_UK_EN.find(([stem]) => lower.startsWith(stem));
      return hit ? hit[1] : token;
    })
    .join(' ')
    .trim();
}
