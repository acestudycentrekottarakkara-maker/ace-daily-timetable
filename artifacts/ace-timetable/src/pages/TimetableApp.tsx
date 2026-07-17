import React, { useState, useRef } from 'react';
import { format } from 'date-fns';
import html2canvas from 'html2canvas';
import { Trash2, Plus, Download, Check, ChevronsUpDown } from 'lucide-react';
import aceLogo from '@assets/0_131489_1784188542472.jpg';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';

import { useData, formatSlot } from '@/context/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList, CommandSeparator,
} from '@/components/ui/command';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ─── Constants ────────────────────────────────────────────────────────────────

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
];

// ─── Searchable Combobox ──────────────────────────────────────────────────────

interface ComboboxProps {
  value: string;
  onChange: (v: string) => void;
  items: string[];
  placeholder?: string;
  emptyMessage?: string;
  onAddNew?: () => void;
  addNewLabel?: string;
  disabled?: boolean;
}

function SearchableCombobox({
  value, onChange, items, placeholder = 'Select…',
  emptyMessage = 'No results.', onAddNew, addNewLabel = 'Add new…', disabled,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          disabled={disabled}
          className={cn(
            'w-full justify-between bg-white border-muted-foreground/20 font-normal h-10 px-3',
            !value && 'text-muted-foreground',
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
              {emptyMessage}
            </CommandEmpty>
            <CommandGroup>
              {items.map(item => (
                <CommandItem
                  key={item}
                  value={item}
                  onSelect={() => { onChange(item); setOpen(false); }}
                  className="cursor-pointer"
                >
                  <Check className={cn('mr-2 h-4 w-4 shrink-0', value === item ? 'opacity-100 text-primary' : 'opacity-0')} />
                  {item}
                </CommandItem>
              ))}
            </CommandGroup>
            {onAddNew && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => { setOpen(false); onAddNew(); }}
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

// ─── Quick-add subject dialog ──────────────────────────────────────────────────

interface QuickAddDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (value: string) => void;
}

function QuickAddDialog({ open, onClose, onConfirm }: QuickAddDialogProps) {
  const [value, setValue] = useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) { setValue(''); setTimeout(() => inputRef.current?.focus(), 80); }
  }, [open]);

  const handleConfirm = () => {
    const t = value.trim();
    if (!t) return;
    onConfirm(t);
    setValue('');
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-xs sm:max-w-sm">
        <DialogHeader><DialogTitle>Add New Subject</DialogTitle></DialogHeader>
        <Input
          ref={inputRef}
          placeholder="Enter subject name"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleConfirm(); if (e.key === 'Escape') onClose(); }}
        />
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleConfirm} disabled={!value.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Check className="w-4 h-4 mr-1" /> Add Subject
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Timetable page ───────────────────────────────────────────────────────────

export default function TimetableApp() {
  const { toast } = useToast();
  const { slots, classes, subjects, addSubject, faculty, rows, addRow, updateRow, removeRow } = useData();

  const today = new Date();
  const todayName = format(today, 'EEEE');
  const [selectedDay, setSelectedDay] = useState(
    DAYS_OF_WEEK.includes(todayName) ? todayName : 'Monday',
  );
  const [selectedDate, setSelectedDate] = useState(format(today, 'yyyy-MM-dd'));
  // Class — default to the first class; updates live when classes change in Manage Classes
  const [selectedClass, setSelectedClass] = useState(() => classes[0] ?? '');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddRowId, setQuickAddRowId] = useState<string | null>(null);

  // ── Helpers ─────────────────────────────────────────────────────────────────

  /** Faculty names who teach the given subject. Returns all if subject is empty. */
  const facultyForSubject = (subject: string): string[] => {
    if (!subject) return faculty.map(f => f.name);
    const filtered = faculty.filter(f => f.subjects.includes(subject)).map(f => f.name);
    return filtered; // empty = no one assigned; shown as "no results"
  };

  /** Handle subject change: update row + auto-select faculty if only one match */
  const handleSubjectChange = (rowId: string, subject: string) => {
    updateRow(rowId, 'subject', subject);

    const matching = faculty.filter(f => f.subjects.includes(subject));
    if (matching.length === 1) {
      // Auto-select the sole matching faculty
      updateRow(rowId, 'faculty', matching[0].name);
    } else {
      // Clear faculty only if current selection no longer teaches this subject
      const row = rows.find(r => r.id === rowId);
      if (row && row.faculty) {
        const stillValid = matching.some(f => f.name === row.faculty);
        if (!stillValid) updateRow(rowId, 'faculty', '');
      }
    }
  };

  // ── Quick-add subject ────────────────────────────────────────────────────────

  const handleQuickAddConfirm = (name: string) => {
    const ok = addSubject(name);
    if (!ok) {
      toast({ title: `"${name}" already exists`, variant: 'destructive' });
    } else {
      toast({ title: `"${name}" added to subjects` });
    }
    if (quickAddRowId) updateRow(quickAddRowId, 'subject', name.trim());
    setQuickAddOpen(false);
    setQuickAddRowId(null);
  };

  // ── Download ─────────────────────────────────────────────────────────────────

  const posterRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!posterRef.current || downloading) return;
    setDownloading(true);
    try {
      const TARGET_W = 1080;
      const TARGET_H = 1350;

      // Scale factor so the capture is exactly 1080 px wide
      const scale = TARGET_W / posterRef.current.offsetWidth;

      // onclone: before html2canvas parses the cloned DOM, walk every element
      // and copy its browser-resolved computed colour values as inline styles.
      // Chrome resolves oklch / oklab / color-mix to rgb() in getComputedStyle,
      // so html2canvas always sees plain rgb() strings it can parse.
      const onclone = (_doc: Document, clonedEl: HTMLElement) => {
        const orig = posterRef.current!;
        const origEls = [orig, ...Array.from(orig.querySelectorAll('*'))] as HTMLElement[];
        const cloneEls = [clonedEl, ...Array.from(clonedEl.querySelectorAll('*'))] as HTMLElement[];
        const COLOR_PROPS = [
          'color', 'background-color',
          'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
          'outline-color', 'text-decoration-color', 'box-shadow',
        ] as const;
        origEls.forEach((el, i) => {
          const clone = cloneEls[i] as HTMLElement | undefined;
          if (!clone) return;
          const cs = window.getComputedStyle(el);
          COLOR_PROPS.forEach(prop => {
            const val = cs.getPropertyValue(prop);
            if (val) clone.style.setProperty(prop, val);
          });
        });
      };

      const captured = await html2canvas(posterRef.current, {
        scale,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone,
      });

      // Compose final 1080×1350 canvas (white background, poster centred top)
      const final = document.createElement('canvas');
      final.width = TARGET_W;
      final.height = TARGET_H;
      const ctx = final.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, TARGET_W, TARGET_H);

      // Draw captured poster — centred horizontally, anchored to top
      const drawH = Math.min(captured.height, TARGET_H);
      const offsetY = Math.max(0, Math.floor((TARGET_H - drawH) / 2));
      ctx.drawImage(captured, 0, 0, TARGET_W, drawH, 0, offsetY, TARGET_W, drawH);

      // Trigger download
      const dateStr = selectedDate || new Date().toISOString().slice(0, 10);
      const filename = `ACE-Daily-Timetable-${dateStr}.jpg`;
      final.toBlob(
        blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
        },
        'image/jpeg',
        0.95,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[ACE Download] Export failed:', err);
      toast({ title: 'Download failed', description: message });
    } finally {
      setDownloading(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="w-full flex flex-col items-center">
      <main className="w-full max-w-2xl px-4 py-8 flex flex-col gap-8">

        {/* ── Class / Day / Date ────────────────────────────────────────── */}
        <Card className="border-t-4 border-t-primary shadow-sm">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              {/* Class row — full width */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Select Class</label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger className="w-full bg-white font-medium">
                    <SelectValue placeholder="Select a class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.length === 0 ? (
                      <SelectItem value="__none__" disabled>
                        No classes — add them in Manage Classes
                      </SelectItem>
                    ) : (
                      classes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)
                    )}
                  </SelectContent>
                </Select>
              </div>
              {/* Day + Date row */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 space-y-2">
                  <label className="text-sm font-semibold text-foreground">Select Day</label>
                  <Select value={selectedDay} onValueChange={setSelectedDay}>
                    <SelectTrigger className="w-full bg-white font-medium">
                      <SelectValue placeholder="Select a day" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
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
            </div>
          </CardContent>
        </Card>

        {/* ── Timetable editor ──────────────────────────────────────────── */}
        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-bold">Timetable Rows</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <AnimatePresence initial={false}>
              {rows.map(row => {
                const facultyItems = facultyForSubject(row.subject);

                return (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, height: 0, scale: 0.97 }}
                    animate={{ opacity: 1, height: 'auto', scale: 1 }}
                    exit={{ opacity: 0, height: 0, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex flex-col sm:flex-row gap-3 p-4 bg-muted/50 rounded-xl border border-border hover:border-primary/40 transition-colors">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">

                        {/* Period */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Period
                          </label>
                          <Select
                            value={row.slotId}
                            onValueChange={val => updateRow(row.id, 'slotId', val)}
                          >
                            <SelectTrigger className="bg-white border-muted-foreground/20 focus:ring-primary h-10">
                              <SelectValue placeholder="Select period…" />
                            </SelectTrigger>
                            <SelectContent>
                              {slots.length === 0 ? (
                                <SelectItem value="__empty__" disabled>
                                  No slots — add in Time Slots tab
                                </SelectItem>
                              ) : (
                                [...slots]
                                  .sort((a, b) => a.period - b.period)
                                  .map(slot => (
                                    <SelectItem key={slot.id} value={slot.id}>
                                      Period {slot.period} — {formatSlot(slot)}
                                    </SelectItem>
                                  ))
                              )}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Subject */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Subject
                          </label>
                          <SearchableCombobox
                            value={row.subject}
                            onChange={val => handleSubjectChange(row.id, val)}
                            items={subjects}
                            placeholder="Select subject…"
                            onAddNew={() => { setQuickAddRowId(row.id); setQuickAddOpen(true); }}
                            addNewLabel="Add new subject…"
                          />
                        </div>

                        {/* Faculty — filtered by selected subject */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Faculty
                            {row.subject && facultyItems.length === 0 && (
                              <span className="ml-1 text-amber-600 normal-case font-normal">(none assigned)</span>
                            )}
                          </label>
                          <SearchableCombobox
                            value={row.faculty}
                            onChange={val => updateRow(row.id, 'faculty', val)}
                            items={facultyItems}
                            placeholder={row.subject && facultyItems.length === 0
                              ? 'No faculty assigned'
                              : 'Select faculty…'}
                            emptyMessage={
                              row.subject
                                ? 'No faculty assigned to this subject. Configure in Manage Data.'
                                : 'No faculty found.'
                            }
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
                );
              })}
            </AnimatePresence>

            <Button
              onClick={addRow}
              variant="outline"
              className="w-full h-12 border-dashed border-2 border-primary/40 text-primary hover:bg-primary/5 font-bold"
            >
              <Plus className="w-5 h-5 mr-2" /> Add Row
            </Button>
          </CardContent>
        </Card>

        {/* ── Poster preview ────────────────────────────────────────────── */}
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground px-1">Preview</h2>

          <div
            ref={posterRef}
            className="rounded-3xl overflow-hidden"
            style={{ boxShadow: '0 8px 40px rgba(180,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10)' }}
          >
            {/* Header — all colours are explicit inline styles; no Tailwind palette/opacity
                variants so html2canvas never encounters oklch or color-mix(in oklab,…) */}
            <div
              className="px-5 pt-6 pb-5 flex flex-col items-center gap-4"
              style={{ background: 'linear-gradient(160deg, #C62828 0%, #B71C1C 100%)', color: '#ffffff' }}
            >
              <div className="rounded-xl overflow-hidden" style={{ boxShadow: '0 4px 6px rgba(0,0,0,0.25)' }}>
                <div className="overflow-hidden flex justify-center" style={{ height: '48px', backgroundColor: '#ffffff' }}>
                  <img src={aceLogo} alt="ACE Study Centre"
                    className="w-auto object-contain object-top" style={{ height: '58px' }} />
                </div>
                <div className="text-center font-black px-3 py-0.5"
                  style={{ backgroundColor: '#7B0000', color: '#ffffff', fontSize: '7px', letterSpacing: '0.07em' }}>
                  ANCHAL | PUNALUR | KOTTARAKKARA | YEROOR
                </div>
              </div>

              <div className="text-center">
                <h2 className="text-2xl sm:text-3xl font-black uppercase"
                  style={{ letterSpacing: '0.12em', textShadow: '0 1px 6px rgba(0,0,0,0.25)', color: '#ffffff' }}>
                  ACE Study Centre
                </h2>
                <div className="flex items-center justify-center gap-3 mt-1.5">
                  <span className="block h-px w-10 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.30)' }} />
                  <span className="text-xs font-bold uppercase tracking-[0.22em]"
                    style={{ color: 'rgba(255,255,255,0.75)' }}>Daily Timetable</span>
                  <span className="block h-px w-10 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.30)' }} />
                </div>
                {/* Class name badge */}
                {selectedClass && (
                  <div className="mt-2 inline-block px-4 py-1 rounded-full font-black text-sm uppercase tracking-wide"
                    style={{ backgroundColor: 'rgba(255,255,255,0.18)', color: '#ffffff', letterSpacing: '0.08em' }}>
                    {selectedClass}
                  </div>
                )}
              </div>

              <div className="flex gap-3 w-full max-w-xs">
                <div className="flex-1 text-center rounded-2xl py-2.5 px-2"
                  style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)' }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
                    style={{ color: 'rgba(255,255,255,0.65)' }}>Day</p>
                  <p className="text-lg font-black leading-tight" style={{ color: '#ffffff' }}>{selectedDay}</p>
                </div>
                <div className="flex-1 text-center rounded-2xl py-2.5 px-2"
                  style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)' }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-0.5"
                    style={{ color: 'rgba(255,255,255,0.65)' }}>Date</p>
                  <p className="text-lg font-black leading-tight" style={{ color: '#ffffff' }}>
                    {selectedDate
                      ? format(new Date(selectedDate + 'T00:00:00'), 'dd MMM yyyy')
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Table */}
            <div style={{ backgroundColor: '#ffffff' }}>
              <div className="grid grid-cols-4 font-black text-xs uppercase tracking-widest"
                style={{ background: '#B71C1C', color: '#ffffff' }}>
                <div className="py-3 px-2 text-center" style={{ borderRight: '1px solid rgba(255,255,255,0.20)' }}>#</div>
                <div className="py-3 px-3" style={{ borderRight: '1px solid rgba(255,255,255,0.20)' }}>Time</div>
                <div className="py-3 px-3" style={{ borderRight: '1px solid rgba(255,255,255,0.20)' }}>Subject</div>
                <div className="py-3 px-3">Faculty</div>
              </div>

              {rows.length === 0 ? (
                <div className="py-12 text-center font-semibold text-sm" style={{ color: '#737373' }}>
                  No rows yet — add rows above
                </div>
              ) : rows.map((row, i) => (
                <div key={row.id}
                  className="grid grid-cols-4"
                  style={{
                    background: i % 2 === 0 ? '#ffffff' : '#fff5f5',
                    borderBottom: i === rows.length - 1 ? 'none' : '1px solid #fee2e2',
                  }}>
                  <div className="py-3.5 px-2 text-center font-black text-base flex items-center justify-center"
                    style={{ color: '#C62828', borderRight: '1px solid #fee2e2' }}>
                    {i + 1}
                  </div>
                  <div className="py-3.5 px-3 flex items-center font-semibold text-sm leading-snug"
                    style={{ color: '#1f2937', borderRight: '1px solid #fee2e2' }}>
                    {(() => { const s = slots.find(sl => sl.id === row.slotId); return s ? formatSlot(s) : '—'; })()}
                  </div>
                  <div className="py-3.5 px-3 flex items-center font-bold text-sm leading-snug"
                    style={{ color: '#111827', borderRight: '1px solid #fee2e2' }}>
                    {row.subject || '—'}
                  </div>
                  <div className="py-3.5 px-3 flex items-center font-medium text-sm leading-snug"
                    style={{ color: '#374151' }}>
                    {row.faculty || '—'}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="py-2.5 px-4 text-center text-white font-bold uppercase tracking-widest"
              style={{ background: '#7B0000', fontSize: '9px', letterSpacing: '0.1em' }}>
              ANCHAL &nbsp;|&nbsp; PUNALUR &nbsp;|&nbsp; KOTTARAKKARA &nbsp;|&nbsp; YEROOR
            </div>
          </div>
        </div>

        {/* ── Download ──────────────────────────────────────────────────── */}
        <div className="pb-12 pt-4">
          <Button
            onClick={handleDownload}
            disabled={downloading}
            size="lg"
            className="w-full h-14 text-lg font-bold shadow-md hover:shadow-lg transition-shadow bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
          >
            <Download className={`w-6 h-6 mr-3 ${downloading ? 'animate-bounce' : ''}`} />
            {downloading ? 'Generating…' : 'Download JPG'}
          </Button>
        </div>
      </main>

      {/* Quick-add subject dialog */}
      <QuickAddDialog
        open={quickAddOpen}
        onClose={() => { setQuickAddOpen(false); setQuickAddRowId(null); }}
        onConfirm={handleQuickAddConfirm}
      />
    </div>
  );
}
