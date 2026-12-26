import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  Globe,
  Compass,
  PlayCircle,
  Upload,
  MessageSquareText,
  Sparkles,
  Download,
  Settings,
  UserCircle2,
} from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { useAuth } from '@/lib/auth-context';

export function Sidebar() {
  const { pathname } = useLocation();
  const { activeProject, activeSources, activeReviews, activeDiscoveryResults, activeCollectionJobs } =
    useReviewLens();
  const { user, isConfigured } = useAuth();

  const pendingDiscoveryCount = activeDiscoveryResults.filter((d) => d.status === 'discovered').length;
  const failedJobsCount = activeCollectionJobs.filter((j) => j.status === 'failed').length;

  const navGroups = [
    {
      label: 'WORKSPACE',
      items: [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        { name: 'Research Projects', href: '/projects', icon: FolderKanban },
      ],
    },
    ...(activeProject
      ? [
          {
            label: activeProject.name.toUpperCase(),
            items: [
              { name: 'Overview', href: '/project/overview', icon: FileText },
              {
                name: 'Sources',
                href: '/project/sources',
                icon: Globe,
                badge: activeSources.length > 0 ? String(activeSources.length) : undefined,
              },
              {
                name: 'Discovery',
                href: '/project/discovery',
                icon: Compass,
                badge: pendingDiscoveryCount > 0 ? String(pendingDiscoveryCount) : undefined,
                badgeVariant: 'amber' as const,
              },
              {
                name: 'Collection Jobs',
                href: '/project/jobs',
                icon: PlayCircle,
                badge: failedJobsCount > 0 ? `${failedJobsCount} failed` : undefined,
                badgeVariant: failedJobsCount > 0 ? ('critical' as const) : undefined,
              },
              { name: 'Imports', href: '/project/imports', icon: Upload },
              {
                name: 'Reviews',
                href: '/project/reviews',
                icon: MessageSquareText,
                badge: activeReviews.length > 0 ? String(activeReviews.length) : undefined,
              },
              { name: 'AI Analysis', href: '/project/analysis', icon: Sparkles },
              { name: 'Exports', href: '/project/exports', icon: Download },
            ],
          },
        ]
      : []),
    {
      label: 'SETTINGS',
      items: [{ name: 'Settings', href: '/settings', icon: Settings }],
    },
  ];

  return (
    <aside className="w-60 bg-white dark:bg-[#0E1013] border-r border-slate-200 dark:border-white/8 flex flex-col justify-between shrink-0 h-screen sticky top-0 text-xs select-none">
      <div className="flex flex-col h-full overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 dark:border-white/8">
          <Link to="/" className="flex items-center gap-2.5 px-1">
            <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-bold text-xs tracking-tight">
              RL
            </div>
            <div>
              <span className="font-semibold tracking-tight text-slate-900 dark:text-[#EDEDED] text-sm block leading-none">
                ReviewLens
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Review Research Workspace
              </span>
            </div>
          </Link>
        </div>

        <nav className="p-2.5 space-y-5 flex-1 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <span className="px-2.5 text-[10px] font-medium text-slate-400 dark:text-slate-500 tracking-wider uppercase block truncate">
                {group.label}
              </span>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive =
                    item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                        isActive
                          ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                            item.badgeVariant === 'critical'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50'
                              : item.badgeVariant === 'amber'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50'
                              : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200/80 dark:border-white/8 text-[11px] text-slate-500 dark:text-slate-400 space-y-2">
          {activeProject && (
            <div className="px-2 py-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Active Project</div>
              <div className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {activeProject.businessName}
              </div>
            </div>
          )}
          <Link
            to="/auth"
            className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <UserCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {user ? user.email : isConfigured ? 'Sign in' : 'Local workspace'}
            </span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
