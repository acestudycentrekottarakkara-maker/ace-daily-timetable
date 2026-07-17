import React, { useState, useRef } from 'react';
import { Trash2, Plus, Pencil, X, Check, GraduationCap, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useData } from '@/context/DataContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// ─── Classes Section ──────────────────────────────────────────────────────────

function ClassesSection() {
  const { classes, addClass, editClass, deleteClass } = useData();
  const { toast } = useToast();

  // Search
  const [search, setSearch] = useState('');

  // Inline add
  const [addMode, setAddMode]   = useState(false);
  const [addValue, setAddValue] = useState('');
  const addRef = useRef<HTMLInputElement>(null);

  // Inline edit
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editValue, setEditValue]     = useState('');
  const editRef = useRef<HTMLInputElement>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // Sorted + filtered list
  const sortedFiltered = [...classes]
    .sort((a, b) => a.localeCompare(b))
    .filter(c => c.toLowerCase().includes(search.toLowerCase().trim()));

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
    toast({ title: `Class "${t}" added successfully` });
    cancelAdd();
  };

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
    toast({ title: `Class renamed to "${t}" successfully` });
    cancelEdit();
  };

  // ── Delete ────────────────────────────────────────────────────────────────

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteClass(deleteTarget);
    toast({ title: `Class "${deleteTarget}" deleted successfully` });
    setDeleteTarget(null);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      <Card className="shadow-sm border-t-4 border-t-primary">
        {/* ── Header ── */}
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-lg font-bold flex items-center gap-2 shrink-0">
              <GraduationCap className="w-5 h-5 text-primary" />
              Classes
              <span className="ml-1 text-sm font-normal text-muted-foreground">
                ({classes.length})
              </span>
            </CardTitle>

            {/* Green Add Class button */}
            <Button
              size="sm"
              onClick={startAdd}
              className="h-8 text-xs gap-1 shrink-0 text-white"
              style={{ backgroundColor: '#16a34a' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#15803d')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#16a34a')}
            >
              <Plus className="w-3.5 h-3.5" /> Add Class
            </Button>
          </div>

          {/* Search box */}
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search classes…"
              className="pl-9 bg-white h-9 text-sm"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-0 space-y-3">
          {/* ── Add input ── */}
          <AnimatePresence>
            {addMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18 }}
              >
                <div className="flex gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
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
                    className="h-10 w-10 shrink-0 text-white"
                    style={{ backgroundColor: '#16a34a' }}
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

          {/* ── List ── */}
          {classes.length === 0 && !addMode ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No classes yet. Click <strong>Add Class</strong> to get started.
            </p>
          ) : sortedFiltered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No classes match <strong>"{search}"</strong>.
            </p>
          ) : (
            <div className="rounded-xl border border-border overflow-hidden">
              <AnimatePresence initial={false}>
                {sortedFiltered.map((item, index) => (
                  <motion.div
                    key={item}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.15 }}
                  >
                    {editingItem === item ? (
                      /* ── Inline edit row ── */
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
                          className="p-1.5 rounded-md text-white transition-colors"
                          style={{ backgroundColor: '#16a34a' }}
                          title="Save"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      /* ── Normal row ── */
                      <div className={cn(
                        'flex items-center justify-between px-4 py-3 border-b border-border last:border-b-0',
                        index % 2 === 0 ? 'bg-white' : 'bg-muted/25',
                      )}>
                        <span className="text-sm font-medium">{item}</span>

                        {/* Action buttons — always visible */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => startEdit(item)}
                            className="p-1.5 rounded-md transition-colors"
                            style={{ color: 'hsl(var(--primary))' }}
                            onMouseEnter={e => {
                              e.currentTarget.style.backgroundColor = 'hsl(var(--primary) / 0.10)';
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 rounded-md text-destructive hover:bg-destructive/10 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Result count when searching */}
          {search.trim() && sortedFiltered.length > 0 && (
            <p className="text-xs text-muted-foreground text-right pr-1">
              {sortedFiltered.length} of {classes.length} classes
            </p>
          )}
        </CardContent>
      </Card>

      {/* ── Delete confirmation dialog ── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Class</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{' '}
              <span className="font-semibold text-foreground">"{deleteTarget}"</span>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="text-white"
              style={{ backgroundColor: 'hsl(var(--destructive))' }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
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
