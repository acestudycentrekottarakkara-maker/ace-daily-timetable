import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  CalendarDays, Clock, GraduationCap, BookOpen, Users, Settings2,
} from 'lucide-react';

import { DataProvider } from '@/context/DataContext';
import TimetableApp from '@/pages/TimetableApp';
import ManageTimeSlotsPage from '@/pages/ManageTimeSlotsPage';
import ManageClassesPage from '@/pages/ManageClassesPage';
import ManageDataPage from '@/pages/ManageDataPage';
import aceLogo from '@assets/0_131489_1784188542472.jpg';

const queryClient = new QueryClient();

type Tab = 'timetable' | 'slots' | 'classes' | 'subjects' | 'faculty' | 'settings';

const NAV: { id: Tab; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'timetable', label: 'Timetable', Icon: CalendarDays  },
  { id: 'slots',     label: 'Slots',     Icon: Clock         },
  { id: 'classes',   label: 'Classes',   Icon: GraduationCap },
  { id: 'subjects',  label: 'Subjects',  Icon: BookOpen      },
  { id: 'faculty',   label: 'Faculty',   Icon: Users         },
  { id: 'settings',  label: 'Settings',  Icon: Settings2     },
];

function Shell() {
  const [activeTab, setActiveTab] = useState<Tab>('timetable');

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center">

      {/* ── Shared sticky header ─────────────────────────────────────────── */}
      <header className="w-full bg-primary text-primary-foreground shadow-sm border-b border-red-800 sticky top-0 z-20">

        {/* Branding row */}
        <div className="flex flex-col items-center pt-5 pb-3 px-4">
          <div className="rounded-xl overflow-hidden mb-2 shadow-sm">
            <div className="overflow-hidden bg-white flex justify-center" style={{ height: '56px' }}>
              <img
                src={aceLogo}
                alt="ACE Study Centre"
                className="w-auto object-contain object-top"
                style={{ height: '68px' }}
              />
            </div>
            <div
              className="bg-[#B71C1C] text-white text-center font-bold tracking-wide px-3 py-0.5"
              style={{ fontSize: '8px', letterSpacing: '0.06em' }}
            >
              ANCHAL | PUNALUR | KOTTARAKKARA | YEROOR
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-center uppercase leading-none">
            ACE Study Centre
          </h1>
          <p className="text-primary-foreground/80 font-medium text-xs sm:text-sm mt-0.5">
            Daily Timetable Generator
          </p>
        </div>

        {/* ── Nav bar ──────────────────────────────────────────────────────── */}
        <nav className="flex border-t border-white/15 overflow-x-auto scrollbar-none">
          {NAV.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={[
                'flex-1 min-w-[4.5rem] flex flex-col items-center justify-center gap-0.5',
                'py-2.5 px-1 text-[11px] font-bold transition-colors whitespace-nowrap',
                activeTab === id
                  ? 'bg-white text-primary border-b-2 border-primary'
                  : 'text-white/75 hover:text-white hover:bg-white/10',
              ].join(' ')}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* ── Page content ─────────────────────────────────────────────────── */}
      {activeTab === 'timetable' && <TimetableApp />}
      {activeTab === 'slots'     && <ManageTimeSlotsPage />}
      {activeTab === 'classes'   && <ManageClassesPage />}
      {activeTab === 'subjects'  && <ManageDataPage section="subjects" />}
      {activeTab === 'faculty'   && <ManageDataPage section="faculty" />}
      {activeTab === 'settings'  && <SettingsPage />}
    </div>
  );
}

function SettingsPage() {
  return (
    <main className="w-full max-w-2xl mx-auto px-4 py-8 pb-16">
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground shadow-sm">
        <Settings2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="font-semibold text-base">Settings</p>
        <p className="text-sm mt-1">Coming soon.</p>
      </div>
    </main>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <DataProvider>
          <Shell />
          <Toaster />
        </DataProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
