import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CalendarDays, Settings2 } from 'lucide-react';

import { DataProvider } from '@/context/DataContext';
import TimetableApp from '@/pages/TimetableApp';
import ManageDataPage from '@/pages/ManageDataPage';
import aceLogo from '@assets/0_131489_1784188542472.jpg';

const queryClient = new QueryClient();

type Tab = 'timetable' | 'manage';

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

        {/* ── Tab bar ──────────────────────────────────────────────────────── */}
        <div className="flex border-t border-white/15 mx-0">
          <button
            onClick={() => setActiveTab('timetable')}
            className={[
              'flex-1 flex items-center justify-center gap-2 py-3 text-sm font-bold transition-colors',
              activeTab === 'timetable'
                ? 'bg-white text-primary border-b-2 border-primary'
                : 'text-white/75 hover:text-white hover:bg-white/10',
            ].join(' ')}
          >
            <CalendarDays className="w-4 h-4" />
            Timetable
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={[
              'flex-1 flex items-center justify-center gap-2 py-3 text-sm font-bold transition-colors',
              activeTab === 'manage'
                ? 'bg-white text-primary border-b-2 border-primary'
                : 'text-white/75 hover:text-white hover:bg-white/10',
            ].join(' ')}
          >
            <Settings2 className="w-4 h-4" />
            Manage Data
          </button>
        </div>
      </header>

      {/* ── Page content ─────────────────────────────────────────────────── */}
      {activeTab === 'timetable' ? <TimetableApp /> : <ManageDataPage />}
    </div>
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
