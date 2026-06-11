import type { ComponentType, SVGProps } from 'react';
import {
  MdBuild,
  MdElevator,
  MdLocalCafe,
  MdLocalLibrary,
  MdLogin,
  MdMeetingRoom,
  MdMenuBook,
  MdQuestionMark,
  MdRestaurant,
  MdSchool,
  MdScience,
  MdSensorDoor,
  MdSportsEsports,
  MdStairs,
  MdWc,
  MdWorkOutline,
} from 'react-icons/md';

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Map of room categories (as returned by GET /api/rooms/categories) to
 * Material Design icons, with translation keys living in messages.
 * Unknown categories fall back to `MdQuestionMark`.
 */
export type CategoryDescriptor = {
  icon: IconType;
  /** Key under `map.categories.labels.*` in messages. */
  labelKey: string;
  /** Distinct accent color (RGB triplet) used for the chip when selected. */
  color: string;
};

/**
 * Fixed palette agreed with the product owner: food-service is red,
 * laboratories orange, leisure yellow, restrooms green, utility blue and
 * workspaces purple — both for the filter chips and the map highlights.
 */
const COLORS = {
  red: '220 38 38',
  orange: '234 88 12',
  yellow: '202 138 4',
  green: '22 163 74',
  blue: '37 99 235',
  purple: '147 51 234',
  teal: '13 148 136',
  slate: '100 116 139',
} as const;

const KNOWN: Record<string, CategoryDescriptor> = {
  'food-service': { icon: MdRestaurant, labelKey: 'foodService', color: COLORS.red },
  food: { icon: MdRestaurant, labelKey: 'foodService', color: COLORS.red },
  cafe: { icon: MdLocalCafe, labelKey: 'cafe', color: COLORS.red },
  cafes: { icon: MdLocalCafe, labelKey: 'cafe', color: COLORS.red },
  café: { icon: MdLocalCafe, labelKey: 'cafe', color: COLORS.red },
  cafés: { icon: MdLocalCafe, labelKey: 'cafe', color: COLORS.red },
  lab: { icon: MdScience, labelKey: 'lab', color: COLORS.orange },
  labs: { icon: MdScience, labelKey: 'lab', color: COLORS.orange },
  laboratory: { icon: MdScience, labelKey: 'lab', color: COLORS.orange },
  recreation: { icon: MdSportsEsports, labelKey: 'recreation', color: COLORS.yellow },
  leisure: { icon: MdSportsEsports, labelKey: 'recreation', color: COLORS.yellow },
  wc: { icon: MdWc, labelKey: 'wc', color: COLORS.green },
  toilet: { icon: MdWc, labelKey: 'wc', color: COLORS.green },
  toilets: { icon: MdWc, labelKey: 'wc', color: COLORS.green },
  restroom: { icon: MdWc, labelKey: 'wc', color: COLORS.green },
  restrooms: { icon: MdWc, labelKey: 'wc', color: COLORS.green },
  utility: { icon: MdBuild, labelKey: 'utility', color: COLORS.blue },
  utilities: { icon: MdBuild, labelKey: 'utility', color: COLORS.blue },
  workspace: { icon: MdWorkOutline, labelKey: 'workspace', color: COLORS.purple },
  workspaces: { icon: MdWorkOutline, labelKey: 'workspace', color: COLORS.purple },
  workshop: { icon: MdBuild, labelKey: 'workshop', color: COLORS.blue },
  workshops: { icon: MdBuild, labelKey: 'workshop', color: COLORS.blue },
  ws: { icon: MdBuild, labelKey: 'workshop', color: COLORS.blue },
  classroom: { icon: MdSchool, labelKey: 'classroom', color: COLORS.teal },
  classrooms: { icon: MdSchool, labelKey: 'classroom', color: COLORS.teal },
  library: { icon: MdLocalLibrary, labelKey: 'library', color: COLORS.teal },
  libraries: { icon: MdLocalLibrary, labelKey: 'library', color: COLORS.teal },
  study: { icon: MdMenuBook, labelKey: 'study', color: COLORS.purple },
  'study-space': { icon: MdMenuBook, labelKey: 'study', color: COLORS.purple },
  'study-spaces': { icon: MdMenuBook, labelKey: 'study', color: COLORS.purple },
  auditorium: { icon: MdMeetingRoom, labelKey: 'auditorium', color: COLORS.teal },
  office: { icon: MdSensorDoor, labelKey: 'office', color: COLORS.slate },
  offices: { icon: MdSensorDoor, labelKey: 'office', color: COLORS.slate },
  stairs: { icon: MdStairs, labelKey: 'stairs', color: COLORS.slate },
  elevator: { icon: MdElevator, labelKey: 'elevator', color: COLORS.slate },
  lift: { icon: MdElevator, labelKey: 'elevator', color: COLORS.slate },
  entrance: { icon: MdLogin, labelKey: 'entrance', color: COLORS.slate },
};

const FALLBACK: CategoryDescriptor = {
  icon: MdQuestionMark,
  labelKey: 'other',
  color: COLORS.slate,
};

export function describeCategory(raw: string): CategoryDescriptor {
  const normalized = raw.trim().toLowerCase();
  return KNOWN[normalized] ?? FALLBACK;
}
