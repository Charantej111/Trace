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
      label: 'Insights',
      items: [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        { name: 'Projects', href: '/projects', icon: FolderKanban },
        ...(activeProject
          ? [
              { name: 'Overview', href: '/project/overview', icon: FileText },
              {
                name: 'Reviews',
                href: '/project/reviews',
                icon: MessageSquareText,
                badge: activeReviews.length > 0 ? String(activeReviews.length) : undefined,
              },
              { name: 'AI Analysis', href: '/project/analysis', icon: Sparkles },
            ]
          : []),
      ],
    },
    ...(activeProject
      ? [
          {
            label: 'Tools',
            items: [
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
                badgeVariant: 'lime' as const,
              },
              {
                name: 'Collection Jobs',
                href: '/project/jobs',
                icon: PlayCircle,
                badge: failedJobsCount > 0 ? `${failedJobsCount}` : undefined,
                badgeVariant: failedJobsCount > 0 ? ('critical' as const) : undefined,
              },
              { name: 'Imports', href: '/project/imports', icon: Upload },
              { name: 'Exports', href: '/project/exports', icon: Download },
            ],
          },
        ]
      : []),
    {
      label: 'Resources',
      items: [
        { name: 'Settings', href: '/settings', icon: Settings },
        {
          name: user ? 'Account' : isConfigured ? 'Sign in' : 'Workspace',
          href: '/auth',
          icon: UserCircle2,
        },
      ],
    },
  ];

  return (
    <aside className="hidden md:flex w-60 bg-white dark:bg-[#171B14] border border-[#E6E8E0] dark:border-white/8 rounded-3xl flex-col justify-between shrink-0 h-full text-xs select-none overflow-hidden shadow-[0_2px_12px_-6px_rgba(28,34,23,0.06)]">
      <div className="flex flex-col h-full overflow-hidden">
        {/* Brand */}
        <div className="px-5 pt-6 pb-5">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-[#F3F4EE] dark:bg-white/10 flex items-center justify-center p-1.5 border border-[#E5E7DF] dark:border-white/10 shrink-0">
              <img src="/trace logo.png" alt="Trace" className="w-full h-full object-contain" />
            </div>
            <span className="font-bold tracking-tight text-[#1C2217] dark:text-white text-[17px] leading-none">
              Trace
            </span>
          </Link>
        </div>

        {/* Navigation Groups */}
        <nav className="px-3 space-y-5 flex-1 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <span className="px-3 text-[11px] font-medium text-[#7C8274] dark:text-slate-500 block">
                {group.label}
              </span>
              <div className="space-y-0.5 pt-0.5">
                {group.items.map((item) => {
                  const isActive =
                    item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-[12.5px] transition-colors ${
                        isActive
                          ? 'bg-[#F1F2EC] dark:bg-white/10 text-[#1C2217] dark:text-white font-semibold'
                          : 'text-[#5C6355] dark:text-[#A4AB9B] hover:text-[#1C2217] dark:hover:text-white hover:bg-[#F7F8F4] dark:hover:bg-white/5 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#2C3422] dark:text-[#CBE878]' : 'text-[#8B9182] dark:text-[#78806F]'
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                            item.badgeVariant === 'critical'
                              ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                              : item.badgeVariant === 'lime'
                              ? 'bg-[#DCEB8F] text-[#222B1A] font-semibold'
                              : 'bg-[#E9EBE3] dark:bg-white/10 text-[#555C4E] dark:text-slate-300'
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

        {/* Active Project Footer */}
        <div className="p-4 border-t border-[#ECEEE7] dark:border-white/8">
          {activeProject ? (
            <div className="px-3 py-2.5 rounded-2xl bg-[#F4F5EF] dark:bg-white/5">
              <div className="text-[10px] uppercase tracking-wider text-[#7C8274]">Active Project</div>
              <div className="text-xs font-semibold text-[#1C2217] dark:text-white truncate mt-0.5">
                {activeProject.businessName}
              </div>
            </div>
          ) : (
            <Link
              to="/projects"
              className="block px-3 py-2 rounded-2xl bg-[#F4F5EF] dark:bg-white/5 text-[11px] font-medium text-[#5C6355] dark:text-slate-300 text-center hover:bg-[#E9EBE3] transition-colors"
            >
              Create your first project
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
