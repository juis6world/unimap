'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Locale = 'uk' | 'en';

const STORAGE_KEY = 'unimap-admin-locale';
const DEFAULT_LOCALE: Locale = 'uk';

type Messages = Record<string, string>;

const uk: Messages = {
  // App shell
  'app.subtitle': 'Адміністрування',
  'app.loading': 'Завантаження…',
  'header.logout': 'Вийти',
  'nav.section': 'Керування',
  'nav.buildings': 'Корпуси',
  'nav.maps': 'Карти поверхів',
  'nav.rooms': 'Приміщення',
  'nav.events': 'Події',
  'nav.users': 'Користувачі',
  'lang.switch': 'Мова інтерфейсу',

  // Login
  'login.title': 'Unimap — Адмін',
  'login.subtitle': 'Увійдіть як адміністратор',
  'login.notAdmin': 'Цей акаунт не має прав адміністратора.',
  'login.logout': 'Вийти',
  'login.email': 'Електронна пошта',
  'login.password': 'Пароль',
  'login.submit': 'Увійти',
  'login.submitting': 'Входимо…',
  'login.err401': 'Невірна пошта або пароль',
  'login.err403': 'Пошту не підтверджено',
  'login.err429': 'Забагато спроб. Спробуйте пізніше',
  'login.errNetwork':
    'Не вдається з’єднатися з сервером (перевірте, що API запущено та CORS дозволяє цей домен)',
  'login.errGeneric': 'Не вдалося увійти. Спробуйте ще раз',

  // Common
  'common.create': 'Створити',
  'common.cancel': 'Скасувати',
  'common.delete': 'Видалити',
  'common.actions': 'Дії',
  'common.status': 'Статус',
  'common.nothingFound': 'Нічого не знайдено',

  // Buildings
  'buildings.title': 'Корпуси',
  'buildings.subtitle': 'Колекції будівель: створення, редагування, публікація та видалення',
  'buildings.all': 'Усі корпуси ({count})',
  'buildings.new': 'Новий корпус',
  'buildings.empty':
    'Ще немає корпусів — створіть перший або завантажте SVG-карту у розділі «Карти поверхів».',
  'buildings.colCode': 'Код',
  'buildings.colName': 'Назва',
  'buildings.colAddress': 'Адреса',
  'buildings.colFloors': 'Поверхів',
  'buildings.statusLive': 'Опубліковано',
  'buildings.statusDraft': 'Чернетка',
  'buildings.publish': 'Опублікувати',
  'buildings.deleteTitle': 'Видалити корпус',
  'buildings.confirmDelete':
    'Видалити корпус «{name}» (#{code}) разом з усіма поверхами, картами та приміщеннями?',
  'buildings.deleted': 'Корпус видалено',
  'buildings.deleteFailed': 'Не вдалося видалити корпус',
  'buildings.published': 'Корпус опубліковано — тепер він видимий у застосунку',
  'buildings.rejectedEmpty': 'Відхилено: немає жодного поверху з картою',
  'buildings.rejectedGraph': 'Відхилено: навігаційний граф не зв’язний',
  'buildings.publishFailed': 'Не вдалося опублікувати',
  'buildings.created': 'Корпус створено',
  'buildings.codeExists': 'Корпус із таким кодом уже існує',
  'buildings.createFailed': 'Не вдалося створити корпус',
  'buildings.formTitle': 'Новий корпус',
  'buildings.fieldCode': 'Код (як в SVG, напр. 02)',
  'buildings.fieldName': 'Назва',
  'buildings.fieldNamePlaceholder': 'Головний корпус',
  'buildings.fieldAddress': 'Адреса (необов’язково)',
  'buildings.editTitle': 'Редагування: {name}',
  'buildings.editAddress': 'Адреса',
  'buildings.saved': 'Зміни збережено',
  'buildings.saveFailed': 'Не вдалося зберегти',
  'buildings.saveChanges': 'Зберегти зміни',

  // Floor maps
  'maps.title': 'Карти поверхів',
  'maps.header': 'Корпус {code} — {name} · статус: {status}',
  'maps.statusLive': 'опубліковано',
  'maps.statusDraft': 'чернетка',
  'maps.choose': 'Оберіть корпус',
  'maps.uploadTitle': 'Завантаження карти поверху',
  'maps.versionsTitle': 'Версії карт поверхів',
  'maps.noBuildings': 'Немає корпусів.',
  'maps.emptyVersions': 'Для цього корпусу ще немає карт — завантажте перший SVG вище.',
  'maps.colFloor': 'Поверх',
  'maps.colVersion': 'Версія',
  'maps.colUploaded': 'Завантажено',
  'maps.colNodes': 'Вузли',
  'maps.colEdges': 'Ребра',
  'maps.colRooms': 'Кімнати',
  'maps.active': 'Активна',
  'maps.archive': 'Архів',
  'maps.uploaded': 'Карту завантажено: корпус {code}, поверх {floor}',
  'maps.uploadFailed': 'Не вдалося завантажити SVG',
  'maps.activated': 'Версію активовано',
  'maps.activateFailed': 'Не вдалося активувати версію',
  'maps.floorDeleted': 'Поверх видалено',
  'maps.floorDeleteFailed': 'Не вдалося видалити поверх',
  'maps.confirmDeleteFloor': 'Видалити поверх {floor} з усіма його версіями карт та приміщеннями?',
  'maps.dropOnlySvg': 'Підтримуються лише .svg файли',
  'maps.dropTitle': 'Перетягніть SVG-файл плану поверху сюди або натисніть, щоб обрати',
  'maps.dropHint':
    'Підтримуються файли .svg з розміткою room / node / edge — корпус і поверх визначаються з вмісту автоматично',
  'maps.uploading': 'Завантаження…',
  'maps.chooseFile': 'Обрати SVG-файл',
  'maps.activateThis': 'Активувати цю версію',
  'maps.deleteFloor': 'Видалити поверх',

  // Rooms
  'rooms.title': 'Аудиторії',
  'rooms.filter': 'Фільтр за назвою / кодом / категорією…',
  'rooms.empty': 'Немає аудиторій.',
  'rooms.selectPrompt': 'Оберіть аудиторію для редагування.',
  'rooms.codeFloor': '{code} · поверх {floor}',
  'rooms.saved': 'Метадані збережено',
  'rooms.saveFailed': 'Не вдалося зберегти',
  'rooms.fieldName': 'Назва',
  'rooms.fieldCategory': 'Категорія',
  'rooms.fieldKeywords': 'Ключові слова (через кому)',
  'rooms.accessible': 'Доступно для людей з інвалідністю',
  'rooms.saveMeta': 'Зберегти метадані',

  // Users
  'users.title': 'Користувачі',
  'users.search': 'Пошук за поштою…',
  'users.colEmail': 'Пошта',
  'users.colRole': 'Роль',
  'users.colCreated': 'Створено',
  'users.guest': '— (гість)',
  'users.roleUpdated': 'Роль оновлено',
  'users.roleUpdateFailed': 'Не вдалося оновити роль',
  'users.deleted': 'Користувача видалено',
  'users.deleteFailed': 'Не вдалося видалити',
  'users.confirmDelete': 'Видалити користувача?',

  // Events
  'events.title': 'Події університету',
  'events.empty': 'Подій ще немає.',
  'events.published': 'опубліковано',
  'events.draft': 'чернетка',
  'events.unpublish': 'Зняти з публікації',
  'events.publish': 'Опублікувати',
  'events.confirmDelete': 'Видалити подію?',
  'events.deleted': 'Подію видалено',
  'events.deleteFailed': 'Не вдалося видалити',
  'events.updateFailed': 'Не вдалося оновити',
  'events.new': 'Нова подія',
  'events.created': 'Подію створено',
  'events.createFailed': 'Не вдалося створити подію',
  'events.fieldTitle': 'Назва',
  'events.fieldDescription': 'Опис',
  'events.fieldBuilding': 'Будівля',
  'events.fieldRoom': 'Аудиторія',
  'events.chooseRoom': '— оберіть —',
  'events.roomOption': '{label} (поверх {floor})',
  'events.fieldStart': 'Початок',
  'events.fieldEnd': 'Завершення',
  'events.publishNow': 'Опублікувати одразу (видно всім користувачам)',
  'events.submit': 'Створити подію',
};

const en: Messages = {
  // App shell
  'app.subtitle': 'Administration',
  'app.loading': 'Loading…',
  'header.logout': 'Log out',
  'nav.section': 'Management',
  'nav.buildings': 'Buildings',
  'nav.maps': 'Floor maps',
  'nav.rooms': 'Rooms',
  'nav.events': 'Events',
  'nav.users': 'Users',
  'lang.switch': 'Interface language',

  // Login
  'login.title': 'Unimap — Admin',
  'login.subtitle': 'Sign in as an administrator',
  'login.notAdmin': 'This account does not have administrator rights.',
  'login.logout': 'Log out',
  'login.email': 'Email',
  'login.password': 'Password',
  'login.submit': 'Sign in',
  'login.submitting': 'Signing in…',
  'login.err401': 'Wrong email or password',
  'login.err403': 'Email is not verified',
  'login.err429': 'Too many attempts. Please try again later',
  'login.errNetwork':
    'Cannot connect to the server (make sure the API is running and CORS allows this domain)',
  'login.errGeneric': 'Sign-in failed. Please try again',

  // Common
  'common.create': 'Create',
  'common.cancel': 'Cancel',
  'common.delete': 'Delete',
  'common.actions': 'Actions',
  'common.status': 'Status',
  'common.nothingFound': 'Nothing found',

  // Buildings
  'buildings.title': 'Buildings',
  'buildings.subtitle': 'Building collections: create, edit, publish and delete',
  'buildings.all': 'All buildings ({count})',
  'buildings.new': 'New building',
  'buildings.empty':
    'No buildings yet — create the first one or upload an SVG map in the “Floor maps” section.',
  'buildings.colCode': 'Code',
  'buildings.colName': 'Name',
  'buildings.colAddress': 'Address',
  'buildings.colFloors': 'Floors',
  'buildings.statusLive': 'Published',
  'buildings.statusDraft': 'Draft',
  'buildings.publish': 'Publish',
  'buildings.deleteTitle': 'Delete building',
  'buildings.confirmDelete':
    'Delete building “{name}” (#{code}) along with all its floors, maps and rooms?',
  'buildings.deleted': 'Building deleted',
  'buildings.deleteFailed': 'Failed to delete building',
  'buildings.published': 'Building published — it is now visible in the app',
  'buildings.rejectedEmpty': 'Rejected: no floor has a map',
  'buildings.rejectedGraph': 'Rejected: navigation graph is not connected',
  'buildings.publishFailed': 'Failed to publish',
  'buildings.created': 'Building created',
  'buildings.codeExists': 'A building with this code already exists',
  'buildings.createFailed': 'Failed to create building',
  'buildings.formTitle': 'New building',
  'buildings.fieldCode': 'Code (as in SVG, e.g. 02)',
  'buildings.fieldName': 'Name',
  'buildings.fieldNamePlaceholder': 'Main building',
  'buildings.fieldAddress': 'Address (optional)',
  'buildings.editTitle': 'Editing: {name}',
  'buildings.editAddress': 'Address',
  'buildings.saved': 'Changes saved',
  'buildings.saveFailed': 'Failed to save',
  'buildings.saveChanges': 'Save changes',

  // Floor maps
  'maps.title': 'Floor maps',
  'maps.header': 'Building {code} — {name} · status: {status}',
  'maps.statusLive': 'published',
  'maps.statusDraft': 'draft',
  'maps.choose': 'Select a building',
  'maps.uploadTitle': 'Upload floor map',
  'maps.versionsTitle': 'Floor map versions',
  'maps.noBuildings': 'No buildings.',
  'maps.emptyVersions': 'No maps for this building yet — upload the first SVG above.',
  'maps.colFloor': 'Floor',
  'maps.colVersion': 'Version',
  'maps.colUploaded': 'Uploaded',
  'maps.colNodes': 'Nodes',
  'maps.colEdges': 'Edges',
  'maps.colRooms': 'Rooms',
  'maps.active': 'Active',
  'maps.archive': 'Archive',
  'maps.uploaded': 'Map uploaded: building {code}, floor {floor}',
  'maps.uploadFailed': 'Failed to upload SVG',
  'maps.activated': 'Version activated',
  'maps.activateFailed': 'Failed to activate version',
  'maps.floorDeleted': 'Floor deleted',
  'maps.floorDeleteFailed': 'Failed to delete floor',
  'maps.confirmDeleteFloor': 'Delete floor {floor} with all its map versions and rooms?',
  'maps.dropOnlySvg': 'Only .svg files are supported',
  'maps.dropTitle': 'Drag an SVG floor-plan file here or click to choose',
  'maps.dropHint':
    'Files .svg with room / node / edge markup are supported — building and floor are detected from the content automatically',
  'maps.uploading': 'Uploading…',
  'maps.chooseFile': 'Choose SVG file',
  'maps.activateThis': 'Activate this version',
  'maps.deleteFloor': 'Delete floor',

  // Rooms
  'rooms.title': 'Rooms',
  'rooms.filter': 'Filter by name / code / category…',
  'rooms.empty': 'No rooms.',
  'rooms.selectPrompt': 'Select a room to edit.',
  'rooms.codeFloor': '{code} · floor {floor}',
  'rooms.saved': 'Metadata saved',
  'rooms.saveFailed': 'Failed to save',
  'rooms.fieldName': 'Name',
  'rooms.fieldCategory': 'Category',
  'rooms.fieldKeywords': 'Keywords (comma-separated)',
  'rooms.accessible': 'Accessible for people with disabilities',
  'rooms.saveMeta': 'Save metadata',

  // Users
  'users.title': 'Users',
  'users.search': 'Search by email…',
  'users.colEmail': 'Email',
  'users.colRole': 'Role',
  'users.colCreated': 'Created',
  'users.guest': '— (guest)',
  'users.roleUpdated': 'Role updated',
  'users.roleUpdateFailed': 'Failed to update role',
  'users.deleted': 'User deleted',
  'users.deleteFailed': 'Failed to delete',
  'users.confirmDelete': 'Delete user?',

  // Events
  'events.title': 'University events',
  'events.empty': 'No events yet.',
  'events.published': 'published',
  'events.draft': 'draft',
  'events.unpublish': 'Unpublish',
  'events.publish': 'Publish',
  'events.confirmDelete': 'Delete event?',
  'events.deleted': 'Event deleted',
  'events.deleteFailed': 'Failed to delete',
  'events.updateFailed': 'Failed to update',
  'events.new': 'New event',
  'events.created': 'Event created',
  'events.createFailed': 'Failed to create event',
  'events.fieldTitle': 'Title',
  'events.fieldDescription': 'Description',
  'events.fieldBuilding': 'Building',
  'events.fieldRoom': 'Room',
  'events.chooseRoom': '— select —',
  'events.roomOption': '{label} (floor {floor})',
  'events.fieldStart': 'Starts',
  'events.fieldEnd': 'Ends',
  'events.publishNow': 'Publish immediately (visible to all users)',
  'events.submit': 'Create event',
};

const MESSAGES: Record<Locale, Messages> = { uk, en };

export type TranslateVars = Record<string, string | number>;
export type TranslateFn = (key: string, vars?: TranslateVars) => string;

function interpolate(template: string, vars?: TranslateVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslateFn;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'uk' || stored === 'en') setLocaleState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const t = useCallback<TranslateFn>(
    (key, vars) => {
      const dict = MESSAGES[locale];
      const template = dict[key] ?? MESSAGES.uk[key] ?? key;
      return interpolate(template, vars);
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within an I18nProvider');
  return ctx;
}

export function useT(): TranslateFn {
  return useI18n().t;
}
