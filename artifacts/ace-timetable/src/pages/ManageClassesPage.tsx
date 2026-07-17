import React, { useState, useRef } from 'react';
import { Trash2, Plus, Pencil, X, Check, GraduationCap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useData } from '@/context/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ─── Classes Section ──────────────────────────────────────────────────────────

function ClassesSection() {
  const { classes, addClass, editClass, deleteClass } = useData();
  const { toast } = useToast();

  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editValue, setEditValue]     = useState('');
  const [addMode, setAddMode]         = useState(false);
  const [addValue, setAddValue]       = useState('');
  const editRef = useRef<HTMLInputElement>(null);
  const addRef  = useRef<HTMLInputElement>(null);

  // ── Edit ──────────────────────────────────────────────────────────────────

  const startEdit = (item: string) => {
    setEditingItem(item);
    setEditValue(item);
    setAddMode(false);
    setTimeout(() => editRef.current?.focus(), 50);
  };

  const cancelEdit = () => { setEditingItem(null); setEditValue(''); };

  const saveEdit = () => {
    if (!editingItem) return;
    const t = editValue.trim();
    if (!t) return;
    if (t === editingItem) { cancelEdit(); return; }
    const ok = editClass(editingItem, t);
    if (!ok) {
      toast({ title: `"${t}" already exists`, variant: 'destructive' });
      return;
    }
    toast({ title: `Renamed to "${t}"` });
    setEditingItem(null);
    setEditValue('');
  };

  // ── Add ───────────────────────────────────────────────────────────────────

  const startAdd = () => {
    setAddMode(true);
    setAddValue('');
    setEditingItem(null);
    setTimeout(() => addRef.current?.focus(), 50);
  };

  const cancelAdd = () => { setAddMode(false); setAddValue(''); };

  const saveAdd = () => {
    const t = addValue.trim();
    if (!t) return;
    const ok = addClass(t);
    if (!ok) {
      toast({ title: `"${t}" already exists`, variant: 'destructive' });
      return;
    }
    toast({ title: `"${t}" added` });
    setAddMode(false);
    setAddValue('');
  };

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = (name: string) => {
    deleteClass(name);
    toast({ title: `"${name}" removed` });
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Card className="shadow-sm border-t-4 border-t-primary">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" />
            Classes
          </CardTitle>
          <Button
            size="sm"
            onClick={startAdd}
            className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Class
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
                  onKeyDown={e => {
                    if (e.key === 'Enter') saveAdd();
                    if (e.key === 'Escape') cancelAdd();
                  }}
                  placeholder="Enter class name…"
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

        {/* List */}
        {classes.length === 0 && !addMode ? (
          <p className="text-sm text-muted-foreground text-center py-6">No classes yet.</p>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <AnimatePresence initial={false}>
              {classes.map((item, index) => (
                <motion.div
                  key={item}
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
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveEdit();
                          if (e.key === 'Escape') cancelEdit();
                        }}
                        className="bg-white flex-1 h-8 text-sm"
                      />
                      <button
                        onClick={saveEdit}
                        className="text-primary hover:text-primary/70 p-1 rounded transition-colors"
                        title="Save"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors"
                        title="Cancel"
                      >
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
                        <button
                          onClick={() => startEdit(item)}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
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

export default function ManageClassesPage() {
  return (
    <main className="w-full max-w-2xl mx-auto px-4 py-8 flex flex-col gap-8 pb-16">
      <ClassesSection />
    </main>
  );
}
