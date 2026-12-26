import React from 'react';
import { Link } from 'react-router-dom';
import { useReviewLens } from '@/lib/reviewlens-store';
import { useAuth } from '@/lib/auth-context';
import { PLATFORM_REGISTRY } from '@/modules/reviewlens/sources/source-registry';

export function SettingsPage() {
  const { aiSettings, updateAISettings } = useReviewLens();
  const { user, isConfigured, signOut } = useAuth();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-[#E5E7DF] dark:border-white/10 pb-4">
        <h1 className="text-xl font-semibold tracking-tight text-[#1C2217] dark:text-white">
          Settings
        </h1>
        <p className="text-xs text-[#6E7466] dark:text-[#A4AB9B] mt-1">
          Manage your account, optional AI analysis, and connected review platforms.
        </p>
      </div>

      {/* Account */}
      <section className="trace-card p-6 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1C2217] dark:text-white">Account</h2>
            <p className="text-[#6E7466] dark:text-[#A4AB9B] mt-1">
              {user
                ? `Signed in as ${user.email}`
                : isConfigured
                ? 'You are not signed in.'
                : 'Using local browser workspace.'}
            </p>
          </div>
          {user ? (
            <button
              onClick={() => signOut()}
              className="px-3.5 py-1.5 rounded-full border border-[#D8DBD1] dark:border-white/15 text-[#1C2217] dark:text-white font-medium hover:bg-[#F3F4EE] dark:hover:bg-white/10 transition-colors"
            >
              Sign Out
            </button>
          ) : (
            isConfigured && (
              <Link to="/auth" className="trace-btn-lime px-4 py-1.5 text-xs">
                Sign In
              </Link>
            )
          )}
        </div>
      </section>

      {/* AI Provider (Optional) */}
      <section className="trace-card p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1C2217] dark:text-white">
              AI Analysis (Optional)
            </h2>
            <p className="text-[#6E7466] dark:text-[#A4AB9B] mt-0.5">
              Optional sentiment and topic extraction. Not required to collect, clean, or export reviews.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 font-medium text-[#1C2217] dark:text-white">
            <input
              type="checkbox"
              checked={aiSettings.enabled}
              onChange={(e) => updateAISettings({ enabled: e.target.checked })}
              className="accent-[#38412C]"
            />
            <span>{aiSettings.enabled ? 'Enabled' : 'Disabled'}</span>
          </label>
        </div>

        {aiSettings.enabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#ECEEE7] dark:border-white/8">
            <label className="space-y-1">
              <span className="text-[#5C6355] dark:text-[#A4AB9B] font-medium">Provider</span>
              <select
                value={aiSettings.provider}
                onChange={(e) =>
                  updateAISettings({ provider: e.target.value as typeof aiSettings.provider })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white"
              >
                <option value="local">Built-in Local Analyzer (no API key)</option>
                <option value="gemini">Google Gemini</option>
              </select>
            </label>

            {aiSettings.provider === 'gemini' && (
              <label className="space-y-1">
                <span className="text-[#5C6355] dark:text-[#A4AB9B] font-medium">Model</span>
                <input
                  value={aiSettings.geminiModel}
                  onChange={(e) => updateAISettings({ geminiModel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white font-mono"
                />
              </label>
            )}
          </div>
        )}
      </section>

      {/* Integrations */}
      <section className="trace-card p-6 space-y-3 text-xs">
        <h2 className="text-sm font-semibold text-[#1C2217] dark:text-white">
          Review Platforms
        </h2>
        <div className="divide-y divide-[#ECEEE7] dark:divide-white/8">
          {(['google_play', 'app_store', 'google_maps', 'trustpilot', 'amazon'] as const).map(
            (key) => {
              const p = PLATFORM_REGISTRY[key];
              const badgeStyle =
                p.defaultStatus === 'supported'
                  ? 'bg-[#E3F1C5] text-[#222B1A]'
                  : p.defaultStatus === 'authorization_required'
                  ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400'
                  : 'bg-[#EFF0EA] text-[#5C6355] dark:bg-white/10 dark:text-[#A4AB9B]';
              return (
                <div key={key} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium text-[#1C2217] dark:text-white">
                      {p.displayName}
                    </div>
                    <div className="text-[11px] text-[#6E7466] dark:text-[#A4AB9B] mt-0.5">
                      {p.description}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${badgeStyle}`}
                  >
                    {p.defaultStatus.replace(/_/g, ' ')}
                  </span>
                </div>
              );
            }
          )}
        </div>
      </section>
    </div>
  );
}
