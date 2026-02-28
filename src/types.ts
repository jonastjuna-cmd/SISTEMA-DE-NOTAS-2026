import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const KNOWLEDGE_AREAS = {
  "LINGUAGENS": ["LÍNGUA PORTUGUESA", "LÍNGUA INGLESA", "EDUCAÇÃO FÍSICA", "ARTE"],
  "MATEMÁTICA": ["MATEMÁTICA"],
  "CIÊNCIAS DA NATUREZA": ["BIOLOGIA", "FÍSICA", "QUÍMICA"],
  "CIÊNCIAS HUMANAS": ["HISTÓRIA", "GEOGRAFIA", "SOCIOLOGIA", "FILOSOFIA"],
  "ENSINO RELIGIOSO": ["ENSINO RELIGIOSO"]
};

export const BNCC_SUBJECTS = Object.values(KNOWLEDGE_AREAS).flat();

export const SCHOOL_CLASSES = [
  "1A", "1B", "1C", "1D", "2A", "2B", "2C", "2D", "3A", "3B", "3C"
];

export const BIMESTERS = [
  { id: 1, name: "1º BIMESTRE", start: "2026-02-10", end: "2026-04-23" },
  { id: 2, name: "2º BIMESTRE", start: "2026-04-24", end: "2026-07-23" },
  { id: 3, name: "3º BIMESTRE", start: "2026-07-24", end: "2026-10-07" },
  { id: 4, name: "4º BIMESTRE", start: "2026-10-08", end: "2026-12-22" }
];

export interface Grade {
  av1: number | null;
  rec1: number | null;
  av2: number | null;
  rec2: number | null;
  av3: number | null;
  rec3: number | null;
}

export interface Student {
  id: string;
  name: string;
  class: string;
  grades: {
    [subjectId: string]: {
      [bimesterId: number]: Grade;
      finalExam?: number | null;
    };
  };
  occurrences: Occurrence[];
  councilStatus?: string;
}

export interface Occurrence {
  id: string;
  date: string;
  professor: string;
  subjectId: string;
  description: string;
}

export interface Subject {
  id: string;
  name: string;
  professor: string;
  classes: string[];
  password: string;
}

export interface SystemSettings {
  passingGrade: number;
  globalPassingGrade: number;
  finalExamTarget: number;
  finalPassingGrade: number;
  masterPassword?: string;
}
