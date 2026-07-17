import React, { useState, useRef } from 'react';
import { Trash2, Plus, Pencil, X, Check, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useData, fmt12h, formatSlot, TimeSlot } from '@/context/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ─── Empty form state ─────────────────────────────────────────────────────────

interface SlotForm {
  period: string;    // string so the <input> stays controlled
  startTime: string; // "09:00"
  endTime: string;   // "10:00"
}

const EMPTY_FORM: SlotForm = { period: '', startTime: '', endTime: '' };

// ─── Inline slot form (shared by add + edit) ──────────────────────────────────

interface SlotFormRowProps {
  form: SlotForm;
  onChange: (f: SlotForm) => void;
  onSave: () => void;
  onCancel: () => void;
  firstRef?: React.RefObject<HTMLInputElement>;
}

function SlotFormRow({ form, onChange, onSave, onCancel, firstRef }: SlotFormRowProps) {
  const handle = (key: keyof SlotForm) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...form, [key]: e.target.value });

  const canSave = form.period.trim() !== '' &&
    Number(form.period) > 0 &&
    form.startTime !== '' &&
    form.endTime !== '' &&
    form.startTime < form.endTime;

  return (
    <div className="flex flex-col gap-2 p-3 bg-primary/5 border border-primary/20 rounded-xl">
      <div className="grid grid-cols-3 gap-2">
        {/* Period number */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Period #
          </label>
          <Input
            ref={firstRef as React.RefObject<HTMLInputElement> | undefined}
            type="number"
            min={1}
            step={1}
            value={form.period}
            onChange={handle('period')}
            onKeyDown={e => { if (e.key === 'Enter' && canSave) onSave(); if (e.key === 'Escape') onCancel(); }}
            placeholder="1"
            className="bg-white h-9 text-sm"
          />
        </div>

        {/* Start time */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Start
          </label>
          <Input
            type="time"
            value={form.startTime}
            onChange={handle('startTime')}
            onKeyDown={e => { if (e.key === 'Enter' && canSave) onSave(); if (e.key === 'Escape') onCancel(); }}
            className="bg-white h-9 text-sm"
          />
        </div>

        {/* End time */}
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            End
          </label>
          <Input
            type="time"
            value={form.endTime}
            onChange={handle('endTime')}
            onKeyDown={e => { if (e.key === 'Enter' && canSave) onSave(); if (e.key === 'Escape') onCancel(); }}
            className="bg-white h-9 text-sm"
          />
        </div>
      </div>

      {/* Validation hint */}
      {form.startTime && form.endTime && form.startTime >= form.endTime && (
        <p className="text-xs text-destructive font-medium">End time must be after start time.</p>
      )}

      <div className="flex gap-2 justify-end">
        <Button
          size="sm"
          variant="outline"
          onClick={onCancel}
          className="h-8 text-xs gap-1"
        >
          <X className="w-3 h-3" /> Cancel
        </Button>
        <Button
          size="sm"
          onClick={onSave}
          disabled={!canSave}
          className="h-8 text-xs bg-primary text-white hover:bg-primary/90 gap-1"
        >
          <Check className="w-3 h-3" /> Save
        </Button>
      </div>
    </div>
  );
}

// ─── Time Slots Section ───────────────────────────────────────────────────────

function TimeSlotsSection() {
  const { slots, addSlot, editSlot, deleteSlot } = useData();
  const { toast } = useToast();

  const [addMode, setAddMode] = useState(false);
  const [addForm, setAddForm] = useState<SlotForm>(EMPTY_FORM);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<SlotForm>(EMPTY_FORM);

  const addRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLInputElement>(null);

  const sortedSlots = [...slots].sort((a, b) => a.period - b.period);

  // Next suggested period number
  const nextPeriod = sortedSlots.length > 0
    ? Math.max(...sortedSlots.map(s => s.period)) + 1
    : 1;

  // ── Add ───────────────────────────────────────────────────────────────────

  const startAdd = () => {
    setAddMode(true);
    setAddForm({ ...EMPTY_FORM, period: String(nextPeriod) });
    setEditingId(null);
    setTimeout(() => addRef.current?.focus(), 50);
  };

  const cancelAdd = () => { setAddMode(false); setAddForm(EMPTY_FORM); };

  const saveAdd = () => {
    const data = {
      period: Number(addForm.period),
      startTime: addForm.startTime,
      endTime: addForm.endTime,
    };
    const ok = addSlot(data);
    if (!ok) {
      toast({ title: `Period ${data.period} already exists`, variant: 'destructive' });
      return;
    }
    toast({ title: `Period ${data.period} added (${fmt12h(data.startTime)} – ${fmt12h(data.endTime)})` });
    cancelAdd();
  };

  // ── Edit ──────────────────────────────────────────────────────────────────

  const startEdit = (slot: TimeSlot) => {
    setEditingId(slot.id);
    setEditForm({ period: String(slot.period), startTime: slot.startTime, endTime: slot.endTime });
    setAddMode(false);
    setTimeout(() => editRef.current?.focus(), 50);
  };

  const cancelEdit = () => { setEditingId(null); setEditForm(EMPTY_FORM); };

  const saveEdit = () => {
    if (!editingId) return;
    const data = {
      period: Number(editForm.period),
      startTime: editForm.startTime,
      endTime: editForm.endTime,
    };
    const ok = editSlot(editingId, data);
    if (!ok) {
      toast({ title: `Period ${data.period} already exists`, variant: 'destructive' });
      return;
    }
    toast({ title: `Period ${data.period} updated` });
    cancelEdit();
  };

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = (slot: TimeSlot) => {
    deleteSlot(slot.id);
    toast({ title: `Period ${slot.period} removed` });
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Card className="shadow-sm border-t-4 border-t-primary">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Time Slots
          </CardTitle>
          <Button
            size="sm"
            onClick={startAdd}
            className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Slot
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-3">

        {/* Add form */}
        <AnimatePresence>
          {addMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
            >
              <SlotFormRow
                form={addForm}
                onChange={setAddForm}
                onSave={saveAdd}
                onCancel={cancelAdd}
                firstRef={addRef}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* List */}
        {sortedSlots.length === 0 && !addMode ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No time slots yet. Add one to get started.
          </p>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <AnimatePresence initial={false}>
              {sortedSlots.map((slot, index) => (
                <motion.div
                  key={slot.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {editingId === slot.id ? (
                    <div className="border-b border-border last:border-b-0 p-3">
                      <SlotFormRow
                        form={editForm}
                        onChange={setEditForm}
                        onSave={saveEdit}
                        onCancel={cancelEdit}
                        firstRef={editRef}
                      />
                    </div>
                  ) : (
                    <div className={cn(
                      'flex items-center justify-between px-4 py-3 border-b border-border last:border-b-0 group',
                      index % 2 === 0 ? 'bg-white' : 'bg-muted/25',
                    )}>
                      <div className="flex items-center gap-3">
                        {/* Period badge */}
                        <span
                          className="text-xs font-black text-white rounded-md px-2 py-0.5 shrink-0"
                          style={{ backgroundColor: 'hsl(var(--primary))' }}
                        >
                          P{slot.period}
                        </span>
                        <span className="text-sm font-medium">{formatSlot(slot)}</span>
                      </div>

                      <div className="flex items-center gap-0.5 opacity-50 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => startEdit(slot)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(slot)}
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ManageTimeSlotsPage() {
  return (
    <main className="w-full max-w-2xl mx-auto px-4 py-8 flex flex-col gap-8 pb-16">
      <TimeSlotsSection />
    </main>
  );
}
