import React, { useState, useEffect, useCallback, useRef } from 'react';
import { format } from 'date-fns';
import { Trash2, Plus, Download, Settings2, X, Check } from 'lucide-react';
import aceLogo from '@assets/0_131489_1784188542472.jpg';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TimetableRow {
  id: string;
  time: string;
  subject: string;
  faculty: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_SUBJECTS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Botany',
  'Zoology',
  'Computer Science',
  'English',
];

const DEFAULT_FACULTY: string[] = ['Mr. Sharma', 'Ms. Gupta', 'Mr. Rao'];

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
];

const ADD_NEW_SENTINEL = '__add_new__';

// ─── Hook: persisted list ─────────────────────────────────────────────────────

function useLocalStorageList(key: string, defaults: string[]) {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return defaults;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(items));
  }, [key, items]);

  const addItem = useCallback((raw: string): boolean => {
    const trimmed = raw.trim();
    if (!trimmed) return false;
    let added = false;
    setItems(prev => {
      if (prev.some(i => i.toLowerCase() === trimmed.toLowerCase())) return prev;
      added = true;
      return [...prev, trimmed];
    });
    // `added` is set synchronously inside setState callback — close enough for our toast
    return true;
  }, []);

  const removeItem = useCallback((item: string) => {
    setItems(prev => prev.filter(i => i !== item));
  }, []);

  return { items, addItem, removeItem };
}

// ─── Component: Add-item dialog ───────────────────────────────────────────────

interface AddItemDialogProps {
  open: boolean;
  label: string;
  onClose: () => void;
  onConfirm: (value: string) => void;
}

function AddItemDialog({ open, label, onClose, onConfirm }: AddItemDialogProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset on open
  useEffect(() => {
    if (open) {
      setValue('');
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  const handleConfirm = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
    setValue('');
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-xs sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add New {label}</DialogTitle>
        </DialogHeader>
        <Input
          ref={inputRef}
          placeholder={`Enter ${label.toLowerCase()} name`}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleConfirm()}
        />
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!value.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Check className="w-4 h-4 mr-1" />
            Add {label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Component: Manage-lists dialog ──────────────────────────────────────────

interface ManageListsDialogProps {
  open: boolean;
  onClose: () => void;
  subjects: string[];
  removeSubject: (s: string) => void;
  faculty: string[];
  removeFaculty: (f: string) => void;
  onAddSubject: () => void;
  onAddFaculty: () => void;
}

function ManageListsDialog({
  open, onClose,
  subjects, removeSubject,
  faculty, removeFaculty,
  onAddSubject, onAddFaculty,
}: ManageListsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-sm max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Lists</DialogTitle>
        </DialogHeader>

        {/* Subjects */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground">
              Subjects
            </h3>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs text-primary border-primary/40 hover:bg-primary/5"
              onClick={onAddSubject}
            >
              <Plus className="w-3 h-3 mr-1" />
              Add
            </Button>
          </div>
          <div className="rounded-lg border border-border overflow-hidden">
            {subjects.length === 0 && (
              <p className="text-sm text-muted-foreground p-3 text-center">No subjects yet</p>
            )}
            {subjects.map((s, i) => (
              <div
                key={s}
                className={`flex items-center justify-between px-3 py-2 text-sm ${
                  i % 2 === 0 ? 'bg-white' : 'bg-muted/30'
                }`}
              >
                <span>{s}</span>
                <button
                  onClick={() => removeSubject(s)}
                  className="text-muted-foreground hover:text-destructive transition-colors ml-2 flex-shrink-0"
                  title="Remove"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Faculty */}
        <div className="flex flex-col gap-2 mt-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm uppercase tracking-wide text-muted-foreground">
              Faculty
            </h3>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs text-primary border-primary/40 hover:bg-primary/5"
              onClick={onAddFaculty}
            >
              <Plus className="w-3 h-3 mr-1" />
              Add
            </Button>
          </div>
          <div className="rounded-lg border border-border overflow-hidden">
            {faculty.length === 0 && (
              <p className="text-sm text-muted-foreground p-3 text-center">No faculty yet</p>
            )}
            {faculty.map((f, i) => (
              <div
                key={f}
                className={`flex items-center justify-between px-3 py-2 text-sm ${
                  i % 2 === 0 ? 'bg-white' : 'bg-muted/30'
                }`}
              >
                <span>{f}</span>
                <button
                  onClick={() => removeFaculty(f)}
                  className="text-muted-foreground hover:text-destructive transition-colors ml-2 flex-shrink-0"
                  title="Remove"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onClose} className="bg-primary text-primary-foreground hover:bg-primary/90 w-full">
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const DEFAULT_ROWS: TimetableRow[] = [
  { id: uuidv4(), time: '9:00 AM – 10:00 AM',  subject: 'Mathematics',     faculty: 'Mr. Sharma' },
  { id: uuidv4(), time: '10:00 AM – 11:00 AM', subject: 'Physics',         faculty: 'Ms. Gupta'  },
  { id: uuidv4(), time: '11:15 AM – 12:15 PM', subject: 'Chemistry',       faculty: 'Mr. Rao'    },
];

export default function TimetableApp() {
  const { toast } = useToast();
  const today = new Date();
  const todayDayName = format(today, 'EEEE');

  // Persisted lists
  const { items: subjects, addItem: addSubject, removeItem: removeSubject } =
    useLocalStorageList('ace_subjects', DEFAULT_SUBJECTS);
  const { items: faculty, addItem: addFaculty, removeItem: removeFaculty } =
    useLocalStorageList('ace_faculty', DEFAULT_FACULTY);

  // Timetable state
  const [selectedDay, setSelectedDay] = useState(
    DAYS_OF_WEEK.includes(todayDayName) ? todayDayName : 'Monday'
  );
  const [selectedDate, setSelectedDate] = useState(format(today, 'yyyy-MM-dd'));
  const [rows, setRows] = useState<TimetableRow[]>(DEFAULT_ROWS);

  // Dialog state
  const [addSubjectDialog, setAddSubjectDialog] = useState<{ open: boolean; targetRowId: string | null }>({ open: false, targetRowId: null });
  const [addFacultyDialog, setAddFacultyDialog] = useState<{ open: boolean; targetRowId: string | null }>({ open: false, targetRowId: null });
  const [manageOpen, setManageOpen] = useState(false);
  // For manage dialog → quick-open add dialogs
  const [manageAddSubject, setManageAddSubject] = useState(false);
  const [manageAddFaculty, setManageAddFaculty] = useState(false);

  // Row ops
  const addRow = () =>
    setRows(prev => [...prev, { id: uuidv4(), time: '', subject: '', faculty: '' }]);

  const updateRow = (id: string, field: keyof TimetableRow, value: string) =>
    setRows(prev => prev.map(r => (r.id === id ? { ...r, [field]: value } : r)));

  const removeRow = (id: string) =>
    setRows(prev => prev.filter(r => r.id !== id));

  // Subject select handler
  const handleSubjectChange = (rowId: string, value: string) => {
    if (value === ADD_NEW_SENTINEL) {
      setAddSubjectDialog({ open: true, targetRowId: rowId });
    } else {
      updateRow(rowId, 'subject', value);
    }
  };

  // Faculty select handler
  const handleFacultyChange = (rowId: string, value: string) => {
    if (value === ADD_NEW_SENTINEL) {
      setAddFacultyDialog({ open: true, targetRowId: rowId });
    } else {
      updateRow(rowId, 'faculty', value);
    }
  };

  // Confirm add subject (from row dropdown)
  const confirmAddSubject = (value: string) => {
    const already = subjects.some(s => s.toLowerCase() === value.toLowerCase());
    if (already) {
      toast({ title: 'Subject already exists', variant: 'destructive' });
    } else {
      addSubject(value);
      toast({ title: `"${value}" added to subjects` });
    }
    if (addSubjectDialog.targetRowId) {
      updateRow(addSubjectDialog.targetRowId, 'subject', value.trim());
    }
    setAddSubjectDialog({ open: false, targetRowId: null });
  };

  // Confirm add faculty (from row dropdown)
  const confirmAddFaculty = (value: string) => {
    const already = faculty.some(f => f.toLowerCase() === value.toLowerCase());
    if (already) {
      toast({ title: 'Faculty already exists', variant: 'destructive' });
    } else {
      addFaculty(value);
      toast({ title: `"${value}" added to faculty` });
    }
    if (addFacultyDialog.targetRowId) {
      updateRow(addFacultyDialog.targetRowId, 'faculty', value.trim());
    }
    setAddFacultyDialog({ open: false, targetRowId: null });
  };

  // Confirm add from manage dialog
  const confirmManageAddSubject = (value: string) => {
    const already = subjects.some(s => s.toLowerCase() === value.toLowerCase());
    if (already) {
      toast({ title: 'Subject already exists', variant: 'destructive' });
    } else {
      addSubject(value);
      toast({ title: `"${value}" added to subjects` });
    }
    setManageAddSubject(false);
  };

  const confirmManageAddFaculty = (value: string) => {
    const already = faculty.some(f => f.toLowerCase() === value.toLowerCase());
    if (already) {
      toast({ title: 'Faculty already exists', variant: 'destructive' });
    } else {
      addFaculty(value);
      toast({ title: `"${value}" added to faculty` });
    }
    setManageAddFaculty(false);
  };

  const handleDownload = () => {
    toast({
      title: 'Download feature coming soon!',
      description: 'Image generation will be available in a future update.',
    });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="w-full bg-primary text-primary-foreground py-6 px-4 flex flex-col items-center justify-center sticky top-0 z-10 shadow-sm border-b border-red-800">
        <div className="rounded-xl overflow-hidden mb-3 shadow-sm">
          <div className="overflow-hidden bg-white flex justify-center" style={{ height: '66px' }}>
            <img src={aceLogo} alt="ACE Study Centre" className="w-auto object-contain object-top" style={{ height: '80px' }} />
          </div>
          <div className="bg-[#B71C1C] text-white text-center font-bold tracking-wide px-3 py-1" style={{ fontSize: '9px', letterSpacing: '0.06em' }}>
            ANCHAL | PUNALUR | KOTTARAKKARA | YEROOR
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-center uppercase">
          ACE Study Centre
        </h1>
        <p className="text-primary-foreground/90 font-medium text-sm sm:text-base mt-1">
          Daily Timetable Generator
        </p>
      </header>

      <main className="w-full max-w-2xl px-4 py-8 flex flex-col gap-8">
        {/* ── Day / Date ──────────────────────────────────────────────────── */}
        <Card className="border-t-4 border-t-primary shadow-sm">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-semibold text-foreground">Select Day</label>
                <Select value={selectedDay} onValueChange={setSelectedDay}>
                  <SelectTrigger className="w-full bg-white font-medium">
                    <SelectValue placeholder="Select a day" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map(day => (
                      <SelectItem key={day} value={day}>{day}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <label className="text-sm font-semibold text-foreground">Select Date</label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  className="font-medium bg-white"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Editor ──────────────────────────────────────────────────────── */}
        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold">Timetable Rows</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setManageOpen(true)}
                className="text-xs h-8 gap-1.5 text-muted-foreground border-border hover:text-primary hover:border-primary/40"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Manage Lists
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {rows.map(row => (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, height: 0, scale: 0.95 }}
                    animate={{ opacity: 1, height: 'auto', scale: 1 }}
                    exit={{ opacity: 0, height: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex flex-col sm:flex-row gap-3 p-4 bg-muted/50 rounded-xl border border-border group hover:border-primary/40 transition-colors">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                        {/* Time */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Time
                          </label>
                          <Input
                            placeholder="e.g. 9:00 AM – 10:00 AM"
                            value={row.time}
                            onChange={e => updateRow(row.id, 'time', e.target.value)}
                            className="bg-white border-muted-foreground/20 focus-visible:ring-primary"
                          />
                        </div>

                        {/* Subject dropdown */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Subject
                          </label>
                          <Select
                            value={row.subject || ''}
                            onValueChange={value => handleSubjectChange(row.id, value)}
                          >
                            <SelectTrigger className="w-full bg-white border-muted-foreground/20 focus:ring-primary">
                              <SelectValue placeholder="Select subject" />
                            </SelectTrigger>
                            <SelectContent>
                              {subjects.map(s => (
                                <SelectItem key={s} value={s}>{s}</SelectItem>
                              ))}
                              <SelectItem value={ADD_NEW_SENTINEL} className="text-primary font-semibold border-t border-border mt-1 pt-2">
                                <span className="flex items-center gap-1">
                                  <Plus className="w-3.5 h-3.5" />
                                  Add new subject…
                                </span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Faculty dropdown */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Faculty
                          </label>
                          <Select
                            value={row.faculty || ''}
                            onValueChange={value => handleFacultyChange(row.id, value)}
                          >
                            <SelectTrigger className="w-full bg-white border-muted-foreground/20 focus:ring-primary">
                              <SelectValue placeholder="Select faculty" />
                            </SelectTrigger>
                            <SelectContent>
                              {faculty.map(f => (
                                <SelectItem key={f} value={f}>{f}</SelectItem>
                              ))}
                              <SelectItem value={ADD_NEW_SENTINEL} className="text-primary font-semibold border-t border-border mt-1 pt-2">
                                <span className="flex items-center gap-1">
                                  <Plus className="w-3.5 h-3.5" />
                                  Add new faculty…
                                </span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Delete */}
                      <div className="flex items-end justify-end mt-2 sm:mt-0">
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => removeRow(row.id)}
                          className="w-full sm:w-10 h-10 hover:bg-destructive/90"
                          title="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <Button
              onClick={addRow}
              variant="outline"
              className="w-full h-12 border-dashed border-2 border-primary/40 text-primary hover:bg-primary/5 hover:text-primary transition-colors font-bold"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Row
            </Button>
          </CardContent>
        </Card>

        {/* ── Live Preview ─────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground px-1">Preview</h2>

          {/* Poster card */}
          <div
            className="rounded-3xl overflow-hidden"
            style={{ boxShadow: '0 8px 40px rgba(180,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10)' }}
          >
            {/* ── Poster header ── */}
            <div
              className="text-white px-5 pt-6 pb-5 flex flex-col items-center gap-4"
              style={{ background: 'linear-gradient(160deg, #C62828 0%, #B71C1C 100%)' }}
            >
              {/* Logo */}
              <div className="rounded-xl overflow-hidden shadow-md">
                <div className="overflow-hidden bg-white flex justify-center" style={{ height: '48px' }}>
                  <img
                    src={aceLogo}
                    alt="ACE Study Centre"
                    className="w-auto object-contain object-top"
                    style={{ height: '58px' }}
                  />
                </div>
                <div
                  className="bg-[#7B0000] text-white text-center font-black px-3 py-0.5"
                  style={{ fontSize: '7px', letterSpacing: '0.07em' }}
                >
                  ANCHAL | PUNALUR | KOTTARAKKARA | YEROOR
                </div>
              </div>

              {/* Institution name */}
              <div className="text-center">
                <h2
                  className="text-2xl sm:text-3xl font-black uppercase"
                  style={{ letterSpacing: '0.12em', textShadow: '0 1px 6px rgba(0,0,0,0.25)' }}
                >
                  ACE Study Centre
                </h2>
                <div className="flex items-center justify-center gap-3 mt-1.5">
                  <span className="block h-px w-10 bg-white/30 rounded-full" />
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-white/75">
                    Daily Timetable
                  </span>
                  <span className="block h-px w-10 bg-white/30 rounded-full" />
                </div>
              </div>

              {/* Day / Date badges */}
              <div className="flex gap-3 w-full max-w-xs">
                <div
                  className="flex-1 text-center rounded-2xl py-2.5 px-2 border border-white/25"
                  style={{ background: 'rgba(255,255,255,0.12)' }}
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/65 mb-0.5">Day</p>
                  <p className="text-lg font-black leading-tight">{selectedDay}</p>
                </div>
                <div
                  className="flex-1 text-center rounded-2xl py-2.5 px-2 border border-white/25"
                  style={{ background: 'rgba(255,255,255,0.12)' }}
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/65 mb-0.5">Date</p>
                  <p className="text-lg font-black leading-tight">
                    {selectedDate
                      ? format(new Date(selectedDate + 'T00:00:00'), 'dd MMM yyyy')
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* ── Table ── */}
            <div className="bg-white">
              {/* Column headers — equal widths */}
              <div
                className="grid grid-cols-4 text-white font-black text-xs uppercase tracking-widest"
                style={{ background: '#B71C1C' }}
              >
                <div className="py-3 px-2 text-center border-r border-white/20">#</div>
                <div className="py-3 px-3 border-r border-white/20">Time</div>
                <div className="py-3 px-3 border-r border-white/20">Subject</div>
                <div className="py-3 px-3">Faculty</div>
              </div>

              {rows.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground font-semibold text-sm">
                  No rows yet — add rows above
                </div>
              ) : (
                <div>
                  {rows.map((row, index) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-4 border-b border-red-100 last:border-b-0"
                      style={{ background: index % 2 === 0 ? '#ffffff' : '#fff5f5' }}
                    >
                      <div className="py-3.5 px-2 text-center font-black text-base text-[#C62828] border-r border-red-100 flex items-center justify-center">
                        {index + 1}
                      </div>
                      <div className="py-3.5 px-3 border-r border-red-100 flex items-center font-semibold text-gray-800 text-sm leading-snug">
                        {row.time || '—'}
                      </div>
                      <div className="py-3.5 px-3 border-r border-red-100 flex items-center font-bold text-gray-900 text-sm leading-snug">
                        {row.subject || '—'}
                      </div>
                      <div className="py-3.5 px-3 flex items-center font-medium text-gray-700 text-sm leading-snug">
                        {row.faculty || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ── Poster footer ── */}
            <div
              className="py-2.5 px-4 text-center text-white font-bold uppercase tracking-widest"
              style={{ background: '#7B0000', fontSize: '9px', letterSpacing: '0.1em' }}
            >
              ANCHAL &nbsp;|&nbsp; PUNALUR &nbsp;|&nbsp; KOTTARAKKARA &nbsp;|&nbsp; YEROOR
            </div>
          </div>
        </div>

        {/* ── Download ─────────────────────────────────────────────────────── */}
        <div className="pb-12 pt-4">
          <Button
            onClick={handleDownload}
            size="lg"
            className="w-full h-14 text-lg font-bold shadow-md hover:shadow-lg transition-shadow bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Download className="w-6 h-6 mr-3" />
            Download JPG
          </Button>
        </div>
      </main>

      {/* ── Dialogs ──────────────────────────────────────────────────────────── */}

      {/* Add subject (from row dropdown) */}
      <AddItemDialog
        open={addSubjectDialog.open}
        label="Subject"
        onClose={() => setAddSubjectDialog({ open: false, targetRowId: null })}
        onConfirm={confirmAddSubject}
      />

      {/* Add faculty (from row dropdown) */}
      <AddItemDialog
        open={addFacultyDialog.open}
        label="Faculty"
        onClose={() => setAddFacultyDialog({ open: false, targetRowId: null })}
        onConfirm={confirmAddFaculty}
      />

      {/* Manage Lists */}
      <ManageListsDialog
        open={manageOpen}
        onClose={() => setManageOpen(false)}
        subjects={subjects}
        removeSubject={removeSubject}
        faculty={faculty}
        removeFaculty={removeFaculty}
        onAddSubject={() => { setManageOpen(false); setManageAddSubject(true); }}
        onAddFaculty={() => { setManageOpen(false); setManageAddFaculty(true); }}
      />

      {/* Add subject (from manage dialog) */}
      <AddItemDialog
        open={manageAddSubject}
        label="Subject"
        onClose={() => { setManageAddSubject(false); setManageOpen(true); }}
        onConfirm={value => { confirmManageAddSubject(value); setManageOpen(true); }}
      />

      {/* Add faculty (from manage dialog) */}
      <AddItemDialog
        open={manageAddFaculty}
        label="Faculty"
        onClose={() => { setManageAddFaculty(false); setManageOpen(true); }}
        onConfirm={value => { confirmManageAddFaculty(value); setManageOpen(true); }}
      />
    </div>
  );
}
