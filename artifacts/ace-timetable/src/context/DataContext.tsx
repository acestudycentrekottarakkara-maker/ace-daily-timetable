import React, {
  createContext, useContext, useState, useEffect, useCallback,
} from 'react';
import { v4 as uuidv4 } from 'uuid';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FacultyMember {
  id: string;
  name: string;
  mobile: string;       // empty string = not set
  subjects: string[];   // subject names this faculty teaches
}

export interface TimetableRow {
  id: string;
  time: string;
  subject: string;
  faculty: string;      // faculty name (display string)
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

export const DEFAULT_SUBJECTS: string[] = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Botany',
  'Zoology',
  'Computer Science',
  'English',
];

export const DEFAULT_CLASSES: string[] = [
  'PLUS ONE SCIENCE A',
  'PLUS ONE SCIENCE B',
  'PLUS ONE SCIENCE C',
  'PLUS TWO SCIENCE A',
  'PLUS TWO SCIENCE B',
  'PLUS TWO SCIENCE C',
  'PLUS ONE COMMERCE A',
  'PLUS TWO COMMERCE A',
];

const DEFAULT_FACULTY: FacultyMember[] = [
  { id: uuidv4(), name: 'Mr. Sharma', mobile: '', subjects: ['Mathematics'] },
  { id: uuidv4(), name: 'Ms. Gupta',  mobile: '', subjects: ['Physics'] },
  { id: uuidv4(), name: 'Mr. Rao',    mobile: '', subjects: ['Chemistry'] },
];

const DEFAULT_ROWS: TimetableRow[] = [
  { id: uuidv4(), time: '9:00 AM – 10:00 AM',  subject: 'Mathematics', faculty: 'Mr. Sharma' },
  { id: uuidv4(), time: '10:00 AM – 11:00 AM', subject: 'Physics',     faculty: 'Ms. Gupta'  },
  { id: uuidv4(), time: '11:15 AM – 12:15 PM', subject: 'Chemistry',   faculty: 'Mr. Rao'    },
];

// ─── Storage helpers ──────────────────────────────────────────────────────────

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p) && p.length > 0) return p as T;
    }
  } catch { /* ignore */ }
  return fallback;
}

// ─── Context shape ────────────────────────────────────────────────────────────

export interface DataContextValue {
  // Classes
  classes: string[];
  addClass:    (name: string) => boolean;
  editClass:   (oldName: string, newName: string) => boolean;
  deleteClass: (name: string) => void;

  // Subjects
  subjects: string[];
  addSubject:    (name: string) => boolean;
  editSubject:   (oldName: string, newName: string) => boolean;
  deleteSubject: (name: string) => void;

  // Faculty
  faculty: FacultyMember[];
  addFaculty:    (member: Omit<FacultyMember, 'id'>) => void;
  editFaculty:   (id: string, data: Omit<FacultyMember, 'id'>) => void;
  deleteFaculty: (id: string) => void;

  // Timetable rows
  rows: TimetableRow[];
  addRow:    () => void;
  updateRow: (id: string, field: keyof TimetableRow, value: string) => void;
  removeRow: (id: string) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be inside <DataProvider>');
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [classes, setClasses] = useState<string[]>(() =>
    load('ace_classes_v1', DEFAULT_CLASSES),
  );
  const [subjects, setSubjects] = useState<string[]>(() =>
    load('ace_subjects_v2', DEFAULT_SUBJECTS),
  );
  const [faculty, setFaculty] = useState<FacultyMember[]>(() =>
    load('ace_faculty_v2', DEFAULT_FACULTY),
  );
  const [rows, setRows] = useState<TimetableRow[]>(() =>
    load('ace_rows_v1', DEFAULT_ROWS),
  );

  // Persist
  useEffect(() => { localStorage.setItem('ace_classes_v1',  JSON.stringify(classes));  }, [classes]);
  useEffect(() => { localStorage.setItem('ace_subjects_v2', JSON.stringify(subjects)); }, [subjects]);
  useEffect(() => { localStorage.setItem('ace_faculty_v2',  JSON.stringify(faculty));  }, [faculty]);
  useEffect(() => { localStorage.setItem('ace_rows_v1',     JSON.stringify(rows));     }, [rows]);

  // ── Class CRUD ──────────────────────────────────────────────────────────────

  const addClass = useCallback((name: string): boolean => {
    const t = name.trim();
    if (!t) return false;
    if (classes.some(c => c.toLowerCase() === t.toLowerCase())) return false;
    setClasses(prev => [...prev, t]);
    return true;
  }, [classes]);

  const editClass = useCallback((oldName: string, newName: string): boolean => {
    const t = newName.trim();
    if (!t) return false;
    if (classes.some(c => c.toLowerCase() === t.toLowerCase() && c !== oldName)) return false;
    setClasses(prev => prev.map(c => c === oldName ? t : c));
    return true;
  }, [classes]);

  const deleteClass = useCallback((name: string) => {
    setClasses(prev => prev.filter(c => c !== name));
  }, []);

  // ── Subject CRUD ────────────────────────────────────────────────────────────

  const addSubject = useCallback((name: string): boolean => {
    const t = name.trim();
    if (!t) return false;
    if (subjects.some(s => s.toLowerCase() === t.toLowerCase())) return false;
    setSubjects(prev => [...prev, t]);
    return true;
  }, [subjects]);

  const editSubject = useCallback((oldName: string, newName: string): boolean => {
    const t = newName.trim();
    if (!t) return false;
    if (subjects.some(s => s.toLowerCase() === t.toLowerCase() && s !== oldName)) return false;
    // Update subjects list
    setSubjects(prev => prev.map(s => s === oldName ? t : s));
    // Update faculty subject lists
    setFaculty(prev => prev.map(f => ({
      ...f, subjects: f.subjects.map(s => s === oldName ? t : s),
    })));
    // Update timetable rows
    setRows(prev => prev.map(r => r.subject === oldName ? { ...r, subject: t } : r));
    return true;
  }, [subjects]);

  const deleteSubject = useCallback((name: string) => {
    setSubjects(prev => prev.filter(s => s !== name));
    setFaculty(prev => prev.map(f => ({
      ...f, subjects: f.subjects.filter(s => s !== name),
    })));
    setRows(prev => prev.map(r =>
      r.subject === name ? { ...r, subject: '', faculty: '' } : r,
    ));
  }, []);

  // ── Faculty CRUD ────────────────────────────────────────────────────────────

  const addFaculty = useCallback((member: Omit<FacultyMember, 'id'>) => {
    setFaculty(prev => [...prev, { ...member, id: uuidv4() }]);
  }, []);

  const editFaculty = useCallback((id: string, data: Omit<FacultyMember, 'id'>) => {
    setFaculty(prev => {
      const old = prev.find(f => f.id === id);
      // Sync rows if name changed
      if (old && old.name !== data.name) {
        setRows(rows => rows.map(r =>
          r.faculty === old.name ? { ...r, faculty: data.name } : r,
        ));
      }
      return prev.map(f => f.id === id ? { ...data, id } : f);
    });
  }, []);

  const deleteFaculty = useCallback((id: string) => {
    setFaculty(prev => {
      const member = prev.find(f => f.id === id);
      if (member) {
        setRows(r => r.map(row =>
          row.faculty === member.name ? { ...row, faculty: '' } : row,
        ));
      }
      return prev.filter(f => f.id !== id);
    });
  }, []);

  // ── Row CRUD ────────────────────────────────────────────────────────────────

  const addRow = useCallback(() => {
    setRows(prev => [...prev, { id: uuidv4(), time: '', subject: '', faculty: '' }]);
  }, []);

  const updateRow = useCallback((id: string, field: keyof TimetableRow, value: string) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  }, []);

  const removeRow = useCallback((id: string) => {
    setRows(prev => prev.filter(r => r.id !== id));
  }, []);

  return (
    <DataContext.Provider value={{
      classes, addClass, editClass, deleteClass,
      subjects, addSubject, editSubject, deleteSubject,
      faculty, addFaculty, editFaculty, deleteFaculty,
      rows, addRow, updateRow, removeRow,
    }}>
      {children}
    </DataContext.Provider>
  );
}
