import React, { useState, useEffect, useCallback, useRef } from 'react';
import { format } from 'date-fns';
import {
  Trash2, Plus, Download, Pencil, X, Check, ChevronsUpDown,
} from 'lucide-react';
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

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
  'Malayalam',
];

const DEFAULT_FACULTY: string[] = ['Mr. Sharma', 'Ms. Gupta', 'Mr. Rao'];

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
];

// ─── Hook: persisted list with full CRUD ──────────────────────────────────────

function useLocalStorageList(key: string, defaults: string[]) {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* ignore */ }
    return defaults;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(items));
  }, [key, items]);

  const addItem = useCallback((raw: string): boolean => {
    const trimmed = raw.trim();
    if (!trimmed) return false;
    const exists = items.some(i => i.toLowerCase() === trimmed.toLowerCase());
    if (exists) return false;
    setItems(prev => [...prev, trimmed]);
    return true;
  }, [items]);

  const editItem = useCallback((oldVal: string, newVal: string): boolean => {
    const trimmed = newVal.trim();
    if (!trimmed) return false;
    const conflict = items.some(
      i => i.toLowerCase() === trimmed.toLowerCase() && i !== oldVal,
    );
    if (conflict) return false;
    setItems(prev => prev.map(i => (i === oldVal ? trimmed : i)));
    return true;
  }, [items]);

  const removeItem = useCallback((item: string) => {
    setItems(prev => prev.filter(i => i !== item));
  }, []);

  return { items, addItem, editItem, removeItem };
}

// ─── Component: Searchable combobox ──────────────────────────────────────────

interface SearchableComboboxProps {
  value: string;
  onChange: (value: string) => void;
  items: string[];
  placeholder?: string;
  onAddNew?: () => void;
  addNewLabel?: string;
  className?: string;
}

function SearchableCombobox({
  value,
  onChange,
  items,
  placeholder = 'Select…',
  onAddNew,
  addNewLabel = 'Add new…',
  className,
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'w-full justify-between bg-white border-muted-foreground/20 font-normal h-10 px-3',
            !value && 'text-muted-foreground',
            className,
          )}
        >
          <span className="truncate text-sm">{value || placeholder}</span>
          <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0"
        style={{ width: 'var(--radix-popover-trigger-width)' }}
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search…" className="h-9" />
          <CommandList>
            <CommandEmpty className="py-4 text-sm text-center text-muted-foreground">
              No results found.
            </CommandEmpty>
            <CommandGroup>
              {items.map(item => (
                <CommandItem
                  key={item}
                  value={item}
                  onSelect={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4 shrink-0',
                      value === item ? 'opacity-100 text-primary' : 'opacity-0',
                    )}
                  />
                  {item}
                </CommandItem>
              ))}
            </CommandGroup>
            {onAddNew && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => {
                      setOpen(false);
                      onAddNew();
                    }}
                    className="cursor-pointer text-primary font-semibold"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    {addNewLabel}
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Component: Quick-add dialog ──────────────────────────────────────────────

interface QuickAddDialogProps {
  open: boolean;
  label: string;
  onClose: () => void;
  onConfirm: (value: string) => void;
}

function QuickAddDialog({ open, label, onClose, onConfirm }: QuickAddDialogProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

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
          onKeyDown={e => {
            if (e.key === 'Enter') handleConfirm();
            if (e.key === 'Escape') onClose();
          }}
        />
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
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

// ─── Component: Manage section (subjects or faculty) ──────────────────────────

interface ManageSectionProps {
  title: string;
  items: string[];
  onAdd: (value: string) => boolean;
  onEdit: (oldVal: string, newVal: string) => boolean;
  onDelete: (item: string) => void;
  addLabel?: string;
}

function ManageSection({
  title, items, onAdd, onEdit, onDelete, addLabel = 'Add',
}: ManageSectionProps) {
  const { toast } = useToast();
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [addMode, setAddMode] = useState(false);
  const [addValue, setAddValue] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  const startEdit = (item: string) => {
    setEditingItem(item);
    setEditValue(item);
    setAddMode(false);
    setTimeout(() => editInputRef.current?.focus(), 50);
  };

  const cancelEdit = () => { setEditingItem(null); setEditValue(''); };

  const saveEdit = () => {
    if (!editingItem) return;
    const trimmed = editValue.trim();
    if (!trimmed) return;
    if (trimmed === editingItem) { cancelEdit(); return; }
    const ok = onEdit(editingItem, trimmed);
    if (!ok) {
      toast({ title: `"${trimmed}" already exists`, variant: 'destructive' });
      return;
    }
    setEditingItem(null);
    setEditValue('');
    toast({ title: `Updated to "${trimmed}"` });
  };

  const startAdd = () => {
    setAddMode(true);
    setAddValue('');
    setEditingItem(null);
    setTimeout(() => addInputRef.current?.focus(), 50);
  };

  const cancelAdd = () => { setAddMode(false); setAddValue(''); };

  const saveAdd = () => {
    const trimmed = addValue.trim();
    if (!trimmed) return;
    const ok = onAdd(trimmed);
    if (!ok) {
      toast({ title: `"${trimmed}" already exists`, variant: 'destructive' });
      return;
    }
    setAddMode(false);
    setAddValue('');
    toast({ title: `"${trimmed}" added` });
  };

  return (
    <Card className="shadow-sm border-t-4 border-t-primary">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold">{title}</CardTitle>
          <Button
            size="sm"
            onClick={startAdd}
            className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            {addLabel}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        {/* Add-new row */}
        <AnimatePresence>
          {addMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
            >
              <div className="flex gap-2 p-3 bg-primary/5 border border-primary/20 rounded-xl">
                <Input
                  ref={addInputRef}
                  value={addValue}
                  onChange={e => setAddValue(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') saveAdd();
                    if (e.key === 'Escape') cancelAdd();
                  }}
                  placeholder={`Enter ${title.toLowerCase()} name…`}
                  className="bg-white flex-1"
                />
                <Button
                  size="icon"
                  onClick={saveAdd}
                  disabled={!addValue.trim()}
                  className="h-10 w-10 shrink-0 bg-primary text-white hover:bg-primary/90"
                  title="Save"
                >
                  <Check className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={cancelAdd}
                  className="h-10 w-10 shrink-0"
                  title="Cancel"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Item list */}
        {items.length === 0 && !addMode ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No {title.toLowerCase()} yet. Click "{addLabel}" to add one.
          </p>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <AnimatePresence initial={false}>
              {items.map((item, index) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {editingItem === item ? (
                    /* ── Edit mode ── */
                    <div
                      className={cn(
                        'flex items-center gap-2 px-3 py-2 border-b border-border last:border-b-0 bg-primary/5',
                      )}
                    >
                      <Input
                        ref={editInputRef}
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveEdit();
                          if (e.key === 'Escape') cancelEdit();
                        }}
                        className="bg-white flex-1 h-8 text-sm"
                      />
                      <button
                        onClick={saveEdit}
                        className="text-primary hover:text-primary/70 transition-colors p-1 rounded"
                        title="Save"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded"
                        title="Cancel"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    /* ── Display mode ── */
                    <div
                      className={cn(
                        'flex items-center justify-between px-4 py-3 border-b border-border last:border-b-0 group',
                        index % 2 === 0 ? 'bg-white' : 'bg-muted/25',
                      )}
                    >
                      <span className="text-sm font-medium text-foreground">{item}</span>
                      <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => startEdit(item)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDelete(item)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const DEFAULT_ROWS: TimetableRow[] = [
  { id: uuidv4(), time: '9:00 AM – 10:00 AM',  subject: 'Mathematics', faculty: 'Mr. Sharma' },
  { id: uuidv4(), time: '10:00 AM – 11:00 AM', subject: 'Physics',     faculty: 'Ms. Gupta'  },
  { id: uuidv4(), time: '11:15 AM – 12:15 PM', subject: 'Chemistry',   faculty: 'Mr. Rao'    },
];

export default function TimetableApp() {
  const { toast } = useToast();
  const today = new Date();
  const todayDayName = format(today, 'EEEE');

  // ── Persisted lists ────────────────────────────────────────────────────────
  const {
    items: subjects, addItem: addSubject, editItem: editSubject, removeItem: removeSubjectRaw,
  } = useLocalStorageList('ace_subjects', DEFAULT_SUBJECTS);

  const {
    items: faculty, addItem: addFaculty, editItem: editFaculty, removeItem: removeFacultyRaw,
  } = useLocalStorageList('ace_faculty', DEFAULT_FACULTY);

  // ── Timetable state ────────────────────────────────────────────────────────
  const [selectedDay, setSelectedDay] = useState(
    DAYS_OF_WEEK.includes(todayDayName) ? todayDayName : 'Monday',
  );
  const [selectedDate, setSelectedDate] = useState(format(today, 'yyyy-MM-dd'));
  const [rows, setRows] = useState<TimetableRow[]>(DEFAULT_ROWS);

  // ── Quick-add dialog (triggered from combobox "Add new…") ─────────────────
  const [quickAdd, setQuickAdd] = useState<{
    open: boolean;
    type: 'subject' | 'faculty';
    rowId: string;
  } | null>(null);

  // ── Row operations ─────────────────────────────────────────────────────────
  const addRow = () =>
    setRows(prev => [...prev, { id: uuidv4(), time: '', subject: '', faculty: '' }]);

  const updateRow = (id: string, field: keyof TimetableRow, value: string) =>
    setRows(prev => prev.map(r => (r.id === id ? { ...r, [field]: value } : r)));

  const removeRow = (id: string) =>
    setRows(prev => prev.filter(r => r.id !== id));

  // ── Subject management (with row sync on rename/delete) ────────────────────
  const handleEditSubject = (oldVal: string, newVal: string): boolean => {
    const ok = editSubject(oldVal, newVal);
    if (ok) setRows(prev => prev.map(r => r.subject === oldVal ? { ...r, subject: newVal } : r));
    return ok;
  };

  const handleDeleteSubject = (val: string) => {
    removeSubjectRaw(val);
    setRows(prev => prev.map(r => r.subject === val ? { ...r, subject: '' } : r));
    toast({ title: `"${val}" removed from subjects` });
  };

  // ── Faculty management (with row sync on rename/delete) ────────────────────
  const handleEditFaculty = (oldVal: string, newVal: string): boolean => {
    const ok = editFaculty(oldVal, newVal);
    if (ok) setRows(prev => prev.map(r => r.faculty === oldVal ? { ...r, faculty: newVal } : r));
    return ok;
  };

  const handleDeleteFaculty = (val: string) => {
    removeFacultyRaw(val);
    setRows(prev => prev.map(r => r.faculty === val ? { ...r, faculty: '' } : r));
    toast({ title: `"${val}" removed from faculty` });
  };

  // ── Quick-add confirm ──────────────────────────────────────────────────────
  const handleQuickAddConfirm = (value: string) => {
    if (!quickAdd) return;
    const trimmed = value.trim();

    if (quickAdd.type === 'subject') {
      const ok = addSubject(trimmed);
      if (!ok) {
        toast({ title: `"${trimmed}" already exists`, variant: 'destructive' });
      } else {
        toast({ title: `"${trimmed}" added to subjects` });
      }
      updateRow(quickAdd.rowId, 'subject', trimmed);
    } else {
      const ok = addFaculty(trimmed);
      if (!ok) {
        toast({ title: `"${trimmed}" already exists`, variant: 'destructive' });
      } else {
        toast({ title: `"${trimmed}" added to faculty` });
      }
      updateRow(quickAdd.rowId, 'faculty', trimmed);
    }
    setQuickAdd(null);
  };

  // ── Download ───────────────────────────────────────────────────────────────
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
            <img
              src={aceLogo}
              alt="ACE Study Centre"
              className="w-auto object-contain object-top"
              style={{ height: '80px' }}
            />
          </div>
          <div
            className="bg-[#B71C1C] text-white text-center font-bold tracking-wide px-3 py-1"
            style={{ fontSize: '9px', letterSpacing: '0.06em' }}
          >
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

        {/* ── Timetable editor ────────────────────────────────────────────── */}
        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-bold">Timetable Rows</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {rows.map(row => (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, height: 0, scale: 0.97 }}
                    animate={{ opacity: 1, height: 'auto', scale: 1 }}
                    exit={{ opacity: 0, height: 0, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex flex-col sm:flex-row gap-3 p-4 bg-muted/50 rounded-xl border border-border hover:border-primary/40 transition-colors">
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

                        {/* Subject — searchable combobox */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Subject
                          </label>
                          <SearchableCombobox
                            value={row.subject}
                            onChange={val => updateRow(row.id, 'subject', val)}
                            items={subjects}
                            placeholder="Select subject…"
                            onAddNew={() =>
                              setQuickAdd({ open: true, type: 'subject', rowId: row.id })
                            }
                            addNewLabel="Add new subject…"
                          />
                        </div>

                        {/* Faculty — searchable combobox */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Faculty
                          </label>
                          <SearchableCombobox
                            value={row.faculty}
                            onChange={val => updateRow(row.id, 'faculty', val)}
                            items={faculty}
                            placeholder="Select faculty…"
                            onAddNew={() =>
                              setQuickAdd({ open: true, type: 'faculty', rowId: row.id })
                            }
                            addNewLabel="Add new faculty…"
                          />
                        </div>
                      </div>

                      {/* Delete row */}
                      <div className="flex items-end justify-end mt-1 sm:mt-0">
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => removeRow(row.id)}
                          className="w-full sm:w-10 h-10"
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
              className="w-full h-12 border-dashed border-2 border-primary/40 text-primary hover:bg-primary/5 font-bold"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Row
            </Button>
          </CardContent>
        </Card>

        {/* ── Manage Subjects ──────────────────────────────────────────────── */}
        <ManageSection
          title="Manage Subjects"
          items={subjects}
          onAdd={addSubject}
          onEdit={handleEditSubject}
          onDelete={handleDeleteSubject}
          addLabel="Add Subject"
        />

        {/* ── Manage Faculty ───────────────────────────────────────────────── */}
        <ManageSection
          title="Manage Faculty"
          items={faculty}
          onAdd={addFaculty}
          onEdit={handleEditFaculty}
          onDelete={handleDeleteFaculty}
          addLabel="Add Faculty"
        />

        {/* ── Live Preview ─────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground px-1">Preview</h2>

          <div
            className="rounded-3xl overflow-hidden"
            style={{ boxShadow: '0 8px 40px rgba(180,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10)' }}
          >
            {/* Poster header */}
            <div
              className="text-white px-5 pt-6 pb-5 flex flex-col items-center gap-4"
              style={{ background: 'linear-gradient(160deg, #C62828 0%, #B71C1C 100%)' }}
            >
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

            {/* Poster table */}
            <div className="bg-white">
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

            {/* Poster footer */}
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

      {/* ── Quick-add dialog (from combobox) ─────────────────────────────────── */}
      <QuickAddDialog
        open={!!quickAdd?.open}
        label={quickAdd?.type === 'subject' ? 'Subject' : 'Faculty'}
        onClose={() => setQuickAdd(null)}
        onConfirm={handleQuickAddConfirm}
      />
    </div>
  );
}
