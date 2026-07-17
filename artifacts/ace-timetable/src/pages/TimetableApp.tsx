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

      const naturalW = posterRef.current.offsetWidth;
      const naturalH = posterRef.current.offsetHeight;

      // Compute a scale that fits the poster inside 1080×1350 without cropping.
      // Primary: scale to full 1080 px width.
      // Fallback: if that makes the height exceed 1350 px, scale to fit height
      // instead and let white margins appear on the sides.
      const scaleByW = TARGET_W / naturalW;
      const scale    = naturalH * scaleByW > TARGET_H
        ? TARGET_H / naturalH
        : scaleByW;

      // onclone: resolve any oklch / color-mix browser values to plain rgb()
      // before html2canvas parses the cloned DOM.
      const onclone = (_doc: Document, clonedEl: HTMLElement) => {
        const orig = posterRef.current!;
        const origEls  = [orig,      ...Array.from(orig.querySelectorAll('*'))]      as HTMLElement[];
        const cloneEls = [clonedEl,  ...Array.from(clonedEl.querySelectorAll('*'))]  as HTMLElement[];
        const COLOR_PROPS = [
          'color', 'background-color',
          'border-top-color', 'border-right-color',
          'border-bottom-color', 'border-left-color',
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

      // Capture the poster at the chosen scale.
      // captured.width  = naturalW * scale  (≤ 1080)
      // captured.height = naturalH * scale  (≤ 1350)
      const captured = await html2canvas(posterRef.current, {
        scale,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone,
        // Explicitly tell html2canvas the element's full scroll dimensions so it
        // never clips to the visible viewport height.
        width:  naturalW,
        height: naturalH,
        windowWidth:  naturalW,
        windowHeight: naturalH,
      });

      // Place the captured image centered on a 1080×1350 white canvas.
      // Draw at its actual pixel dimensions — no stretching.
      const final = document.createElement('canvas');
      final.width  = TARGET_W;
      final.height = TARGET_H;
      const ctx = final.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, TARGET_W, TARGET_H);

      const drawW   = captured.width;
      const drawH   = captured.height;
      const offsetX = Math.floor((TARGET_W - drawW) / 2);
      const offsetY = Math.floor((TARGET_H - drawH) / 2);
      ctx.drawImage(captured, offsetX, offsetY);

      // Export at maximum quality
      const dateStr  = selectedDate || new Date().toISOString().slice(0, 10);
      const filename = `ACE-Daily-Timetable-${dateStr}.jpg`;
      final.toBlob(
        blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a   = document.createElement('a');
          a.href     = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
        },
        'image/jpeg',
        1.0,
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

          {/* posterRef captures this entire div for html2canvas.
              All colours use explicit hex/rgba — no Tailwind palette or
              opacity-modifier utilities — so html2canvas never encounters
              oklch or color-mix(in oklab, …). */}
          <div
            ref={posterRef}
            style={{
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 8px 40px rgba(180,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10)',
              backgroundColor: '#ffffff',
            }}
          >

            {/* ── Compact red header (~40% shorter than before) ── */}
            <div
              style={{
                background: 'linear-gradient(160deg, #C62828 0%, #B71C1C 100%)',
                color: '#ffffff',
                padding: '14px 20px 12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {/* Logo — slightly smaller */}
              <div style={{ borderRadius: '10px', overflow: 'hidden', boxShadow: '0 3px 6px rgba(0,0,0,0.28)' }}>
                <div style={{ height: '38px', backgroundColor: '#ffffff', display: 'flex', justifyContent: 'center', overflow: 'hidden' }}>
                  <img
                    src={aceLogo}
                    alt="ACE Study Centre"
                    style={{ width: 'auto', height: '48px', objectFit: 'contain', objectPosition: 'top' }}
                  />
                </div>
                <div style={{ backgroundColor: '#7B0000', color: '#ffffff', textAlign: 'center', fontWeight: 900, fontSize: '7px', letterSpacing: '0.07em', padding: '2px 10px' }}>
                  ANCHAL | PUNALUR | KOTTARAKKARA | YEROOR
                </div>
              </div>

              {/* Title */}
              <div style={{ textAlign: 'center', marginTop: '2px' }}>
                <div style={{ fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '18px', textShadow: '0 1px 5px rgba(0,0,0,0.25)', color: '#ffffff' }}>
                  ACE Study Centre
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '4px' }}>
                  <span style={{ display: 'block', height: '1px', width: '32px', borderRadius: '9999px', backgroundColor: 'rgba(255,255,255,0.30)' }} />
                  <span style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.22em', fontSize: '9px', color: 'rgba(255,255,255,0.80)' }}>
                    Daily Timetable
                  </span>
                  <span style={{ display: 'block', height: '1px', width: '32px', borderRadius: '9999px', backgroundColor: 'rgba(255,255,255,0.30)' }} />
                </div>
              </div>
            </div>

            {/* ── White info section ── */}
            <div style={{ backgroundColor: '#ffffff', borderBottom: '2px solid #B71C1C' }}>
              {(
                [
                  { label: 'Class', value: selectedClass || '—' },
                  { label: 'Day',   value: selectedDay },
                  {
                    label: 'Date',
                    value: selectedDate
                      ? format(new Date(selectedDate + 'T00:00:00'), 'dd MMM yyyy')
                      : '—',
                  },
                ] as const
              ).map((item, idx) => (
                <div
                  key={item.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '9px 20px',
                    borderBottom: idx < 2 ? '1px solid #f3f4f6' : 'none',
                  }}
                >
                  <span style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', fontSize: '11px', color: '#9ca3af', width: '52px', textAlign: 'right', flexShrink: 0 }}>
                    {item.label}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: '13px', color: '#d1d5db', margin: '0 10px', flexShrink: 0 }}>:</span>
                  <span style={{ fontWeight: 700, fontSize: '14px', color: '#111827', flex: 1 }}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            {/* ── Table ── */}
            <div style={{ backgroundColor: '#ffffff', padding: '14px 14px 0 14px' }}>
              <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>

                {/* Table header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '10% 20% 35% 35%',
                  backgroundColor: '#B71C1C',
                  color: '#ffffff',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontSize: '11px',
                }}>
                  <div style={{ textAlign: 'center', padding: '11px 4px', borderRight: '1px solid rgba(255,255,255,0.22)' }}>Period</div>
                  <div style={{ textAlign: 'center', padding: '11px 6px', borderRight: '1px solid rgba(255,255,255,0.22)' }}>Time</div>
                  <div style={{ textAlign: 'left',   padding: '11px 10px', borderRight: '1px solid rgba(255,255,255,0.22)' }}>Subject</div>
                  <div style={{ textAlign: 'left',   padding: '11px 10px' }}>Faculty</div>
                </div>

                {/* Table rows */}
                {rows.length === 0 ? (
                  <div style={{ padding: '40px 16px', textAlign: 'center', fontWeight: 600, fontSize: '13px', color: '#9ca3af' }}>
                    No rows yet — add rows above
                  </div>
                ) : rows.map((row, i) => {
                  const slot = slots.find(sl => sl.id === row.slotId);
                  return (
                    <div
                      key={row.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '10% 20% 35% 35%',
                        backgroundColor: '#ffffff',
                        borderTop: i === 0 ? 'none' : '1px solid #e5e7eb',
                      }}
                    >
                      {/* Period */}
                      <div style={{ textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '16px', color: '#B71C1C', borderRight: '1px solid #e5e7eb', padding: '13px 4px' }}>
                        {slot ? slot.period : i + 1}
                      </div>
                      {/* Time */}
                      <div style={{ textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '12px', color: '#374151', borderRight: '1px solid #e5e7eb', padding: '13px 6px', lineHeight: '1.35' }}>
                        {slot ? formatSlot(slot) : '—'}
                      </div>
                      {/* Subject */}
                      <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', fontWeight: 700, fontSize: '14px', color: '#111827', borderRight: '1px solid #e5e7eb', padding: '13px 10px' }}>
                        {row.subject || '—'}
                      </div>
                      {/* Faculty */}
                      <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', fontWeight: 500, fontSize: '13px', color: '#374151', padding: '13px 10px' }}>
                        {row.faculty || '—'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Footer ── */}
            <div style={{ backgroundColor: '#7B0000', color: '#ffffff', textAlign: 'center', fontWeight: 700, textTransform: 'uppercase', fontSize: '9px', letterSpacing: '0.10em', padding: '9px 16px', marginTop: '14px' }}>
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
