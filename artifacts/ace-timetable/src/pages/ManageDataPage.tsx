import React, { useState, useRef } from 'react';
import {
  Trash2, Plus, Pencil, X, Check, Phone, BookOpen, ChevronDown, ChevronUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useData, FacultyMember } from '@/context/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ─── Subjects Section ─────────────────────────────────────────────────────────

function SubjectsSection() {
  const { subjects, addSubject, editSubject, deleteSubject } = useData();
  const { toast } = useToast();

  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [addMode, setAddMode] = useState(false);
  const [addValue, setAddValue] = useState('');
  const editRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLInputElement>(null);

  const startEdit = (item: string) => {
    setEditingItem(item); setEditValue(item); setAddMode(false);
    setTimeout(() => editRef.current?.focus(), 50);
  };
  const cancelEdit = () => { setEditingItem(null); setEditValue(''); };

  const saveEdit = () => {
    if (!editingItem) return;
    const t = editValue.trim();
    if (!t) return;
    if (t === editingItem) { cancelEdit(); return; }
    const ok = editSubject(editingItem, t);
    if (!ok) { toast({ title: `"${t}" already exists`, variant: 'destructive' }); return; }
    toast({ title: `Renamed to "${t}"` });
    setEditingItem(null); setEditValue('');
  };

  const startAdd = () => {
    setAddMode(true); setAddValue(''); setEditingItem(null);
    setTimeout(() => addRef.current?.focus(), 50);
  };
  const cancelAdd = () => { setAddMode(false); setAddValue(''); };

  const saveAdd = () => {
    const t = addValue.trim();
    if (!t) return;
    const ok = addSubject(t);
    if (!ok) { toast({ title: `"${t}" already exists`, variant: 'destructive' }); return; }
    toast({ title: `"${t}" added` });
    setAddMode(false); setAddValue('');
  };

  const handleDelete = (name: string) => {
    deleteSubject(name);
    toast({ title: `"${name}" removed` });
  };

  return (
    <Card className="shadow-sm border-t-4 border-t-primary">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            Subjects
          </CardTitle>
          <Button
            size="sm"
            onClick={startAdd}
            className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Subject
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        {/* Add input */}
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
                  ref={addRef}
                  value={addValue}
                  onChange={e => setAddValue(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') saveAdd(); if (e.key === 'Escape') cancelAdd(); }}
                  placeholder="Enter subject name…"
                  className="bg-white flex-1"
                />
                <Button size="icon" onClick={saveAdd} disabled={!addValue.trim()}
                  className="h-10 w-10 shrink-0 bg-primary text-white hover:bg-primary/90" title="Save">
                  <Check className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="outline" onClick={cancelAdd} className="h-10 w-10 shrink-0" title="Cancel">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* List */}
        {subjects.length === 0 && !addMode ? (
          <p className="text-sm text-muted-foreground text-center py-6">No subjects yet.</p>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <AnimatePresence initial={false}>
              {subjects.map((item, index) => (
                <motion.div key={item}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {editingItem === item ? (
                    <div className="flex items-center gap-2 px-3 py-2 bg-primary/5 border-b border-border last:border-b-0">
                      <Input
                        ref={editRef}
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
                        className="bg-white flex-1 h-8 text-sm"
                      />
                      <button onClick={saveEdit} className="text-primary hover:text-primary/70 p-1 rounded transition-colors" title="Save">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={cancelEdit} className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors" title="Cancel">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className={cn(
                      'flex items-center justify-between px-4 py-3 border-b border-border last:border-b-0 group',
                      index % 2 === 0 ? 'bg-white' : 'bg-muted/25',
                    )}>
                      <span className="text-sm font-medium">{item}</span>
                      <div className="flex items-center gap-0.5 opacity-50 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => startEdit(item)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors" title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Delete">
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

// ─── Faculty Dialog (Add / Edit) ──────────────────────────────────────────────

interface FacultyDialogProps {
  open: boolean;
  initial?: FacultyMember;
  onClose: () => void;
  onSave: (data: Omit<FacultyMember, 'id'>) => void;
}

function FacultyDialog({ open, initial, onClose, onSave }: FacultyDialogProps) {
  const { subjects } = useData();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Populate when opening
  React.useEffect(() => {
    if (open) {
      setName(initial?.name ?? '');
      setMobile(initial?.mobile ?? '');
      setSelectedSubjects(initial?.subjects ?? []);
    }
  }, [open, initial]);

  const toggleSubject = (subject: string) => {
    setSelectedSubjects(prev =>
      prev.includes(subject) ? prev.filter(s => s !== subject) : [...prev, subject],
    );
  };

  const handleSave = () => {
    const t = name.trim();
    if (!t) return;
    onSave({ name: t, mobile: mobile.trim(), subjects: selectedSubjects });
    onClose();
  };

  const isEdit = !!initial;

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Faculty' : 'Add Faculty'}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">
              Faculty Name <span className="text-destructive">*</span>
            </label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="e.g. Arun Sir"
              className="bg-white"
              autoFocus
            />
          </div>

          {/* Mobile */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-muted-foreground" />
              Mobile Number
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              value={mobile}
              onChange={e => setMobile(e.target.value)}
              placeholder="e.g. 98765 43210"
              type="tel"
              className="bg-white"
            />
          </div>

          {/* Subjects taught */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
              Subjects Taught
              <span className="text-xs font-normal text-muted-foreground">(select all that apply)</span>
            </label>
            {subjects.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No subjects defined yet. Add subjects first.
              </p>
            ) : (
              <div className="rounded-xl border border-border overflow-hidden">
                {subjects.map((subject, index) => (
                  <label
                    key={subject}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-border last:border-b-0 transition-colors',
                      selectedSubjects.includes(subject)
                        ? 'bg-primary/8'
                        : index % 2 === 0 ? 'bg-white' : 'bg-muted/25',
                      'hover:bg-primary/5',
                    )}
                  >
                    <Checkbox
                      checked={selectedSubjects.includes(subject)}
                      onCheckedChange={() => toggleSubject(subject)}
                      className="border-primary data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                    <span className="text-sm font-medium">{subject}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={!name.trim()}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Check className="w-4 h-4 mr-1" />
            {isEdit ? 'Save Changes' : 'Add Faculty'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Faculty Section ──────────────────────────────────────────────────────────

function FacultySection() {
  const { faculty, subjects, addFaculty, editFaculty, deleteFaculty } = useData();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<FacultyMember | undefined>(undefined);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleAdd = (data: Omit<FacultyMember, 'id'>) => {
    addFaculty(data);
    toast({ title: `"${data.name}" added` });
  };

  const handleEdit = (data: Omit<FacultyMember, 'id'>) => {
    if (!editTarget) return;
    editFaculty(editTarget.id, data);
    toast({ title: `"${data.name}" updated` });
  };

  const handleDelete = (member: FacultyMember) => {
    deleteFaculty(member.id);
    toast({ title: `"${member.name}" removed` });
  };

  const openAdd = () => { setEditTarget(undefined); setDialogOpen(true); };
  const openEdit = (m: FacultyMember) => { setEditTarget(m); setDialogOpen(true); };

  return (
    <>
      <Card className="shadow-sm border-t-4 border-t-primary">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <span className="text-xl">🧑‍🏫</span>
              Faculty
            </CardTitle>
            <Button
              size="sm"
              onClick={openAdd}
              className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Faculty
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {faculty.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No faculty yet. Click "Add Faculty" to get started.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {faculty.map(member => {
                  const isExpanded = expandedId === member.id;
                  return (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <div className="rounded-xl border border-border overflow-hidden">
                        {/* Faculty row header */}
                        <div className="flex items-center gap-2 px-4 py-3 bg-white">
                          {/* Avatar circle */}
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0 uppercase select-none">
                            {member.name.charAt(0)}
                          </div>

                          {/* Name + mobile */}
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm text-foreground truncate">{member.name}</p>
                            {member.mobile && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3" />{member.mobile}
                              </p>
                            )}
                          </div>

                          {/* Subject count badge */}
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : member.id)}
                            className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary/8 hover:bg-primary/15 px-2 py-1 rounded-lg transition-colors"
                          >
                            {member.subjects.length} subject{member.subjects.length !== 1 ? 's' : ''}
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          </button>

                          {/* Actions */}
                          <div className="flex items-center gap-0.5 ml-1">
                            <button
                              onClick={() => openEdit(member)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(member)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Expanded subjects */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <div className="px-4 py-3 bg-muted/30 border-t border-border">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                                  Subjects Taught
                                </p>
                                {member.subjects.length === 0 ? (
                                  <p className="text-xs text-muted-foreground italic">
                                    No subjects assigned — click Edit to add.
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap gap-1.5">
                                    {member.subjects.map(s => (
                                      <Badge
                                        key={s}
                                        variant="secondary"
                                        className="bg-primary/10 text-primary border-0 font-semibold text-xs"
                                      >
                                        ✓ {s}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      <FacultyDialog
        open={dialogOpen}
        initial={editTarget}
        onClose={() => setDialogOpen(false)}
        onSave={editTarget ? handleEdit : handleAdd}
      />
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface ManageDataPageProps {
  /** Render only one section; omit to render both. */
  section?: 'subjects' | 'faculty';
}

export default function ManageDataPage({ section }: ManageDataPageProps = {}) {
  return (
    <main className="w-full max-w-2xl mx-auto px-4 py-8 flex flex-col gap-8 pb-16">
      {(!section || section === 'subjects') && <SubjectsSection />}
      {(!section || section === 'faculty')  && <FacultySection />}
    </main>
  );
}
