import React from 'react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { PLATFORM_REGISTRY } from '@/modules/reviewlens/sources/source-registry';

export function SettingsPage() {
  const { aiSettings, updateAISettings, supabaseReady } = useReviewLens();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-slate-200 dark:border-white/10 pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure optional AI settings, review platform integrations, and workspace status.
        </p>
      </div>

      {/* Profile / Backend status */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-2 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Profile & Storage</h2>
        <p className="text-slate-600 dark:text-slate-300">
          Supabase client configuration:{' '}
          <span className="font-mono font-medium">
            {supabaseReady ? 'Configured (VITE_SUPABASE_URL set)' : 'Not configured (using local workspace storage)'}
          </span>
        </p>
        <p className="text-[11px] text-slate-500">
          Server-side secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`) are strictly restricted from the Vite client bundle.
        </p>
      </section>

      {/* AI Provider (Optional) */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">AI Provider (Optional)</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              AI is optional and not required to collect, clean, explore, or export reviews.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={aiSettings.enabled}
              onChange={(e) => updateAISettings({ enabled: e.target.checked })}
            />
            <span>Enable</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-slate-600 dark:text-slate-300 font-medium">Provider</span>
            <select
              value={aiSettings.provider}
              onChange={(e) => updateAISettings({ provider: e.target.value as typeof aiSettings.provider })}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E]"
            >
              <option value="local">Local Deterministic NLP (no API key)</option>
              <option value="gemini">Google Gemini (server-side API)</option>
              <option value="none">Disabled</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-600 dark:text-slate-300 font-medium">Gemini Model</span>
            <input
              value={aiSettings.geminiModel}
              onChange={(e) => updateAISettings({ geminiModel: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] font-mono"
            />
          </label>
        </div>
      </section>

      {/* Integrations */}
      <section className="p-5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-3 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Source Integrations</h2>
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {(['google_play', 'app_store', 'google_maps', 'trustpilot', 'amazon'] as const).map((key) => {
            const p = PLATFORM_REGISTRY[key];
            return (
              <div key={key} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <div className="font-medium text-slate-900 dark:text-white">{p.displayName}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{p.description}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[10px] font-medium whitespace-nowrap">
                  {p.defaultStatus.replace(/_/g, ' ')}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
