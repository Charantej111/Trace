import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F3F4EE] dark:bg-[#0F120D] text-[#1C2217] dark:text-[#ECEFE6] p-0 md:p-3 gap-0 md:gap-3">
      {/* Left White Rounded Sidebar */}
      <Sidebar />

      {/* Main Content Surface */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#F6F7F2] dark:bg-[#141712] md:rounded-3xl border-0 md:border border-[#E6E8E0] dark:border-white/8">
        <Header />

        <main className="flex-1 overflow-y-auto px-5 md:px-8 py-5 md:py-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
