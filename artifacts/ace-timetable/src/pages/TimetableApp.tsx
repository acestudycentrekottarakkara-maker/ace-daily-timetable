import React, { useState } from 'react';
import { format } from 'date-fns';
import { Trash2, Plus, Download } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';

interface TimetableRow {
  id: string;
  time: string;
  subject: string;
  faculty: string;
}

const DEFAULT_ROWS: TimetableRow[] = [
  {
    id: uuidv4(),
    time: '9:00 AM – 10:00 AM',
    subject: 'Mathematics',
    faculty: 'Mr. Sharma',
  },
  {
    id: uuidv4(),
    time: '10:00 AM – 11:00 AM',
    subject: 'Physics',
    faculty: 'Ms. Gupta',
  },
  {
    id: uuidv4(),
    time: '11:15 AM – 12:15 PM',
    subject: 'Chemistry',
    faculty: 'Mr. Rao',
  },
];

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export default function TimetableApp() {
  const { toast } = useToast();
  const today = new Date();
  
  // Default to today's day name, fallback to Monday if Sunday is 0 (or just format it)
  const todayDayName = format(today, 'EEEE');
  const todayDateString = format(today, 'yyyy-MM-dd');

  const [selectedDay, setSelectedDay] = useState(
    DAYS_OF_WEEK.includes(todayDayName) ? todayDayName : 'Monday'
  );
  const [selectedDate, setSelectedDate] = useState(todayDateString);
  const [rows, setRows] = useState<TimetableRow[]>(DEFAULT_ROWS);

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: uuidv4(), time: '', subject: '', faculty: '' },
    ]);
  };

  const updateRow = (id: string, field: keyof TimetableRow, value: string) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleDownload = () => {
    toast({
      title: 'Download feature coming soon!',
      description: 'Image generation is not yet available in this preview.',
      variant: 'default',
    });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center">
      {/* Header */}
      <header className="w-full bg-primary text-primary-foreground py-6 px-4 flex flex-col items-center justify-center sticky top-0 z-10 shadow-sm border-b border-red-800">
        <div className="rounded-xl overflow-hidden mb-3 shadow-sm">
          {/* Crop out original bottom bar */}
          <div className="overflow-hidden bg-white flex justify-center" style={{ height: '66px' }}>
            <img src={aceLogo} alt="ACE Study Centre" className="w-auto object-contain object-top" style={{ height: '80px' }} />
          </div>
          {/* Replacement locations bar */}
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
        {/* Settings Card */}
        <Card className="border-t-4 border-t-primary shadow-sm">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-semibold text-foreground">
                  Select Day
                </label>
                <Select value={selectedDay} onValueChange={setSelectedDay}>
                  <SelectTrigger className="w-full bg-white font-medium">
                    <SelectValue placeholder="Select a day" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <label className="text-sm font-semibold text-foreground">
                  Select Date
                </label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="font-medium bg-white"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Editor Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-bold">Timetable Rows</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {rows.map((row) => (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0, height: 0, scale: 0.95 }}
                    animate={{ opacity: 1, height: 'auto', scale: 1 }}
                    exit={{ opacity: 0, height: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex flex-col sm:flex-row gap-3 p-4 bg-muted/50 rounded-xl border border-border group hover:border-primary/40 transition-colors relative">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Time
                          </label>
                          <Input
                            placeholder="e.g. 9:00 AM – 10:00 AM"
                            value={row.time}
                            onChange={(e) =>
                              updateRow(row.id, 'time', e.target.value)
                            }
                            className="bg-white border-muted-foreground/20 focus-visible:ring-primary"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Subject
                          </label>
                          <Input
                            placeholder="e.g. Mathematics"
                            value={row.subject}
                            onChange={(e) =>
                              updateRow(row.id, 'subject', e.target.value)
                            }
                            className="bg-white border-muted-foreground/20 focus-visible:ring-primary"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Faculty
                          </label>
                          <Input
                            placeholder="e.g. Mr. Sharma"
                            value={row.faculty}
                            onChange={(e) =>
                              updateRow(row.id, 'faculty', e.target.value)
                            }
                            className="bg-white border-muted-foreground/20 focus-visible:ring-primary"
                          />
                        </div>
                      </div>
                      <div className="flex items-end sm:pb-0.5 justify-end mt-2 sm:mt-0">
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

        {/* Live Preview Card */}
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-foreground px-1">Preview</h2>
          <div className="bg-white rounded-2xl shadow-md border border-border overflow-hidden">
            {/* Preview Header */}
            <div className="bg-primary text-primary-foreground p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="rounded-lg overflow-hidden">
                  {/* Crop out original bottom bar */}
                  <div className="overflow-hidden bg-white flex justify-center" style={{ height: '33px' }}>
                    <img src={aceLogo} alt="ACE Study Centre" className="w-auto object-contain object-top" style={{ height: '40px' }} />
                  </div>
                  {/* Replacement locations bar */}
                  <div className="bg-[#B71C1C] text-white text-center font-bold px-2 py-0.5" style={{ fontSize: '5px', letterSpacing: '0.04em' }}>
                    ANCHAL | PUNALUR | KOTTARAKKARA | YEROOR
                  </div>
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold tracking-tight uppercase leading-none">
                    ACE Study Centre
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-primary-foreground/90 mt-1 uppercase tracking-widest">
                    Daily Timetable
                  </p>
                </div>
              </div>
              <div className="text-right flex flex-col items-end">
                <span className="font-bold text-base sm:text-lg">
                  {selectedDay}
                </span>
                <span className="text-sm font-medium text-primary-foreground/90">
                  {selectedDate
                    ? format(new Date(selectedDate), 'dd MMM yyyy')
                    : 'Select Date'}
                </span>
              </div>
            </div>

            {/* Preview Table */}
            <div className="p-0 sm:p-5 bg-white">
              <div className="w-full border-x border-b sm:border border-border/60 sm:rounded-xl overflow-hidden shadow-sm">
                <div className="grid grid-cols-[3rem_1fr_1fr_1fr] bg-primary text-primary-foreground font-bold text-sm uppercase tracking-wider border-b border-primary/20">
                  <div className="p-3 text-center border-r border-primary/20">#</div>
                  <div className="p-3 border-r border-primary/20">Time</div>
                  <div className="p-3 border-r border-primary/20">Subject</div>
                  <div className="p-3">Faculty</div>
                </div>

                {rows.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground font-medium bg-muted/20">
                    No rows yet — add rows above
                  </div>
                ) : (
                  <div className="divide-y divide-border/60 text-sm font-medium">
                    {rows.map((row, index) => (
                      <div
                        key={row.id}
                        className={`grid grid-cols-[3rem_1fr_1fr_1fr] hover:bg-accent/30 transition-colors ${
                          index % 2 === 0 ? 'bg-white' : 'bg-accent/40'
                        }`}
                      >
                        <div className="p-3 text-center text-muted-foreground border-r border-border/60 flex items-center justify-center">
                          {index + 1}
                        </div>
                        <div className="p-3 border-r border-border/60 flex items-center text-foreground font-semibold">
                          {row.time || '-'}
                        </div>
                        <div className="p-3 border-r border-border/60 flex items-center text-foreground">
                          {row.subject || '-'}
                        </div>
                        <div className="p-3 flex items-center text-foreground">
                          {row.faculty || '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions Bar */}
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
    </div>
  );
}
