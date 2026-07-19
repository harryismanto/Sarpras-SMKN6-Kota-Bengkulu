export interface Classroom {
  id: string;
  name: string;
  major: 'Otomotif' | 'Jaringan & Komputer' | 'Agriteknologi';
  grade: 'X' | 'XI' | 'XII';
}

export interface ClassroomRating {
  id: string;
  classId: string;
  date: string; // Format: YYYY-MM-DD
  kebersihanLantai: number; // 0 to 100
  kerapianMejaKursi: number; // 0 to 100
  kebersihanLuar: number; // 0 to 100
  keamananPintuJendela: number; // 0 to 100
  averageScore: number; // Calculated average of the 4 indicators
  notes?: string;
}

export type Timeframe = 'daily' | 'weekly' | 'monthly' | '6months' | 'yearly';

export interface RatingCategory {
  name: string;
  min: number;
  max: number;
  label: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
  color: string; // Tailwind color class or hex for Recharts
  bgColor: string; // Tailwind background color class
  textClass: string;
}

export const RATING_CATEGORIES: RatingCategory[] = [
  {
    name: 'Sangat Baik',
    min: 86,
    max: 100,
    label: 'Sangat Baik',
    color: '#10b981', // Emerald-500
    bgColor: 'bg-emerald-500/10 border-emerald-500/30',
    textClass: 'text-emerald-400',
  },
  {
    name: 'Baik',
    min: 71,
    max: 85,
    label: 'Baik',
    color: '#3b82f6', // Blue-500
    bgColor: 'bg-blue-500/10 border-blue-500/30',
    textClass: 'text-blue-400',
  },
  {
    name: 'Cukup',
    min: 56,
    max: 70,
    label: 'Cukup',
    color: '#f59e0b', // Amber-500
    bgColor: 'bg-amber-500/10 border-amber-500/30',
    textClass: 'text-amber-400',
  },
  {
    name: 'Kurang',
    min: 0,
    max: 55,
    label: 'Kurang',
    color: '#ef4444', // Red-500
    bgColor: 'bg-rose-500/10 border-rose-500/30',
    textClass: 'text-rose-400',
  },
];

export function getCategory(score: number): RatingCategory {
  return (
    RATING_CATEGORIES.find((cat) => score >= cat.min && score <= cat.max) ||
    RATING_CATEGORIES[3]
  );
}

export interface ClassBgColorOption {
  id: string;
  name: string;
  cardClass: string;
  dotClass: string;
}

export const CLASS_BG_OPTIONS: ClassBgColorOption[] = [
  { id: 'slate', name: 'Default Slate', cardClass: 'bg-slate-900 hover:bg-slate-800 border-slate-750', dotClass: 'bg-slate-800 border-slate-700' },
  { id: 'navy', name: 'Midnight Navy', cardClass: 'bg-blue-950 hover:bg-blue-900 border-blue-900', dotClass: 'bg-blue-600 border-blue-500' },
  { id: 'purple', name: 'Royal Purple', cardClass: 'bg-purple-950 hover:bg-purple-900 border-purple-900', dotClass: 'bg-purple-600 border-purple-500' },
  { id: 'teal', name: 'Teal Lagoon', cardClass: 'bg-teal-950 hover:bg-teal-900 border-teal-900', dotClass: 'bg-teal-600 border-teal-500' },
  { id: 'emerald', name: 'Forest Emerald', cardClass: 'bg-emerald-950 hover:bg-emerald-900 border-emerald-900', dotClass: 'bg-emerald-600 border-emerald-500' },
  { id: 'rose', name: 'Crimson Abyss', cardClass: 'bg-rose-950 hover:bg-rose-900 border-rose-900', dotClass: 'bg-rose-600 border-rose-500' },
  { id: 'amber', name: 'Warm Amber', cardClass: 'bg-amber-950 hover:bg-amber-900 border-amber-900', dotClass: 'bg-amber-600 border-amber-500' },
  { id: 'yellow', name: 'Cyber Yellow', cardClass: 'bg-yellow-950 hover:bg-yellow-900 border-yellow-900', dotClass: 'bg-yellow-500 border-yellow-400' },
  { id: 'zinc', name: 'Metal Gray', cardClass: 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800', dotClass: 'bg-zinc-500 border-zinc-400' },
];

export type ClassroomLayoutType = 'collaborative' | 'ushape' | 'chevron' | 'boardroom' | 'rows';
export type TeacherPositionType = 'front' | 'back' | 'left' | 'right';
export type DoorPositionType = 'front-left' | 'front-right' | 'back-left' | 'back-right';

export interface ClassroomLayoutData {
  classId: string;
  roomWidth: number;   // in meters, e.g. 8
  roomLength: number;  // in meters, e.g. 9
  studentCount: number;
  layoutType: ClassroomLayoutType;
  deskColor: 'wood' | 'teal' | 'blue' | 'slate' | 'emerald';
  studentNames: string[]; // List of names mapping to seat index
  teacherPosition?: TeacherPositionType;
  doorPosition?: DoorPositionType;
}


