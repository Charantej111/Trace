import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Star,
  ArrowRight,
  Compass,
  Upload,
  CheckCircle2,
  AlertCircle,
  Download,
  Sparkles,
  BarChart3,
  Home,
} from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { useAuth } from '@/lib/auth-context';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    projects,
    sources,
    reviews,
    collectionJobs,
    exports: exportRecords,
    activeProject,
    setActiveProjectId,
  } = useReviewLens();

  const [activeTab, setActiveTab] = useState<'welcome' | 'activity' | 'projects'>('welcome');
  const [platformFilter, setPlatformFilter] = useState<string>('all');

  const platforms = useMemo(
    () => Array.from(new Set(reviews.map((r) => r.platform))).sort(),
    [reviews]
  );

  const filteredReviews = useMemo(
    () => (platformFilter === 'all' ? reviews : reviews.filter((r) => r.platform === platformFilter)),
    [reviews, platformFilter]
  );

  const ratedReviews = useMemo(
    () => filteredReviews.filter((r) => typeof r.rating === 'number'),
    [filteredReviews]
  );

  const avgRating = useMemo(() => {
    if (ratedReviews.length === 0) return null;
    const sum = ratedReviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return (sum / ratedReviews.length).toFixed(2);
  }, [ratedReviews]);

  const uniqueRate = useMemo(() => {
    if (filteredReviews.length === 0) return null;
    const uniqueCount = filteredReviews.filter((r) => !r.isDuplicate).length;
    return Math.round((uniqueCount / filteredReviews.length) * 100);
  }, [filteredReviews]);

  const completedJobs = collectionJobs
    .filter((j) => j.status === 'completed' || j.status === 'partial')
    .slice(0, 5);
  const failedJobs = collectionJobs.filter((j) => j.status === 'failed').slice(0, 5);
  const recentExports = exportRecords.slice(0, 5);
  const recentProjects = projects.filter((p) => !p.archivedAt).slice(0, 6);

  const displayName =
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : null);

  return (
    <div className="space-y-6">
      {/* Top Underline Tab Strip (High5 structure) */}
      <div className="flex items-center gap-6 border-b border-[#E5E7DF] dark:border-white/10 text-xs">
        <button
          onClick={() => setActiveTab('welcome')}
          className={`inline-flex items-center gap-2 pb-3 border-b-2 transition-colors ${
            activeTab === 'welcome'
              ? 'border-[#2C3422] dark:border-[#CBE878] text-[#1C2217] dark:text-white font-semibold'
              : 'border-transparent text-[#7C8274] hover:text-[#1C2217] dark:hover:text-white'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
          Welcome
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          className={`inline-flex items-center gap-2 pb-3 border-b-2 transition-colors ${
            activeTab === 'activity'
              ? 'border-[#2C3422] dark:border-[#CBE878] text-[#1C2217] dark:text-white font-semibold'
              : 'border-transparent text-[#7C8274] hover:text-[#1C2217] dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Jobs & Exports
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`inline-flex items-center gap-2 pb-3 border-b-2 transition-colors ${
            activeTab === 'projects'
              ? 'border-[#2C3422] dark:border-[#CBE878] text-[#1C2217] dark:text-white font-semibold'
              : 'border-transparent text-[#7C8274] hover:text-[#1C2217] dark:hover:text-white'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Projects ({projects.length})
        </button>
      </div>

      {activeTab === 'welcome' && (
        <>
          {/* Hero Row: Dark Olive Welcome Card + Average Rating Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 trace-card-olive p-7 md:p-9 flex flex-col justify-between min-h-[200px] relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#CBE878]/10 blur-3xl pointer-events-none" />
              <div className="relative z-10 space-y-2 max-w-lg">
                <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white leading-tight">
                  {displayName ? `Hello, ${displayName}!` : 'Welcome to Trace!'}
                  <br />
                  Nice to see you here.
                </h1>
                <p className="text-xs text-[#D8DEC9] leading-relaxed">
                  Collect customer reviews from authorized sources, import existing datasets, remove duplicates, and export clean research files.
                </p>
              </div>
              <div className="relative z-10 flex flex-wrap items-center gap-2.5 pt-5">
                <Link
                  to="/projects"
                  className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <Compass className="w-3.5 h-3.5" />
                  {activeProject ? 'Manage Projects' : 'Create Research Project'}
                </Link>
                {activeProject && (
                  <Link
                    to="/project/imports"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import CSV / XLSX / JSON
                  </Link>
                )}
              </div>
            </div>

            {/* Right Active Project / Overall Rating Card */}
            <div className="trace-card overflow-hidden flex flex-col justify-between min-h-[200px]">
              <div className="bg-gradient-to-br from-[#6B5440] to-[#3B3026] px-5 py-4 text-white">
                <div className="text-[11px] text-white/75 uppercase tracking-wider">
                  {activeProject ? 'Active Project' : 'Workspace Summary'}
                </div>
                <div className="text-sm font-semibold truncate mt-0.5">
                  {activeProject ? activeProject.businessName : 'No Project Selected'}
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-center gap-2">
                <div className="flex items-baseline justify-between">
                  <div className="text-3xl font-semibold text-[#1C2217] dark:text-white font-mono-numbers">
                    {avgRating ? `${avgRating} Ø` : '— Ø'}
                  </div>
                  <span className="text-[11px] text-[#7C8274]">Overall Period</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#6E7466] dark:text-slate-400">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          avgRating && n <= Math.round(Number(avgRating))
                            ? 'text-[#CBE878] fill-[#CBE878]'
                            : 'text-[#DFE2D8] dark:text-white/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono">({filteredReviews.length} Reviews)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Platform Filter Pills */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xs font-medium text-[#5C6355] dark:text-[#A4AB9B]">
                Dataset snapshot across collected sources
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setPlatformFilter('all')}
                className={`px-4 py-1.5 text-xs font-medium ${
                  platformFilter === 'all' ? 'trace-pill-active' : 'trace-pill'
                }`}
              >
                All Platforms
              </button>
              {platforms.map((p) => (
                <button
                  key={p}
                  onClick={() => setPlatformFilter(p)}
                  className={`px-4 py-1.5 text-xs font-medium capitalize ${
                    platformFilter === p ? 'trace-pill-active' : 'trace-pill'
                  }`}
                >
                  {p.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Column Metric Row (High5 hexagon/lime/olive aesthetic, real counts only) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="trace-card p-6 flex items-center justify-between">
              <div>
                <div className="text-xs text-[#7C8274]">Total Sources</div>
                <div className="text-xs font-medium text-[#1C2217] dark:text-white mt-1">
                  {projects.length} project(s) tracked
                </div>
              </div>
              <div className="w-16 h-16 rounded-2xl bg-[#38412C] text-white flex items-center justify-center text-xl font-bold font-mono-numbers">
                {sources.length}
              </div>
            </div>

            <div className="trace-card p-6 flex items-center justify-between">
              <div>
                <div className="text-xs text-[#7C8274]">Collected Reviews</div>
                <div className="text-xs font-medium text-[#1C2217] dark:text-white mt-1">
                  {avgRating ? `${avgRating} avg rating` : 'No ratings yet'}
                </div>
              </div>
              <div className="w-16 h-16 rounded-2xl bg-[#DCEB8F] text-[#222B1A] flex items-center justify-center text-xl font-bold font-mono-numbers">
                {filteredReviews.length}
              </div>
            </div>

            <div className="trace-card-olive p-6 flex flex-col justify-between gap-3">
              <div className="text-xs font-medium text-[#E4EAD6]">Clean Unique Records</div>
              <div className="flex items-end justify-between gap-2">
                <div className="text-3xl font-semibold font-mono-numbers text-white">
                  {uniqueRate !== null ? `${uniqueRate}%` : '—'}
                </div>
                <Link
                  to={activeProject ? '/project/reviews' : '/projects'}
                  className="px-3 py-1 rounded-full bg-white text-[#1C2217] text-[11px] font-semibold hover:bg-[#F3F4EE] transition-colors"
                >
                  {activeProject ? 'Explore' : 'Get Started'}
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'activity' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <section className="trace-card p-5 space-y-3">
            <h2 className="text-xs font-semibold text-[#1C2217] dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Completed Jobs
            </h2>
            {completedJobs.length === 0 ? (
              <p className="text-xs text-[#7C8274]">No completed collection jobs yet.</p>
            ) : (
              <div className="divide-y divide-[#ECEEE7] dark:divide-white/5">
                {completedJobs.map((job) => (
                  <div key={job.id} className="py-2.5 text-xs flex justify-between gap-2">
                    <span className="truncate font-medium">{job.sourceLabel || job.platform}</span>
                    <span className="font-mono text-[#7C8274] shrink-0">{job.recordsRetrieved}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="trace-card p-5 space-y-3">
            <h2 className="text-xs font-semibold text-[#1C2217] dark:text-white flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              Failed Jobs
            </h2>
            {failedJobs.length === 0 ? (
              <p className="text-xs text-[#7C8274]">No failed jobs.</p>
            ) : (
              <div className="divide-y divide-[#ECEEE7] dark:divide-white/5">
                {failedJobs.map((job) => (
                  <div key={job.id} className="py-2.5 text-xs space-y-0.5">
                    <div className="font-medium truncate">{job.sourceLabel || job.platform}</div>
                    <div className="text-[11px] text-[#7C8274]">{String(job.errorDetails?.message || 'Error')}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="trace-card p-5 space-y-3">
            <h2 className="text-xs font-semibold text-[#1C2217] dark:text-white flex items-center gap-1.5">
              <Download className="w-4 h-4 text-[#5C6355]" />
              Recent Exports
            </h2>
            {recentExports.length === 0 ? (
              <p className="text-xs text-[#7C8274]">No exports generated yet.</p>
            ) : (
              <div className="divide-y divide-[#ECEEE7] dark:divide-white/5">
                {recentExports.map((exp) => (
                  <div key={exp.id} className="py-2.5 text-xs flex justify-between gap-2">
                    <span className="truncate font-medium">{exp.fileName}</span>
                    <span className="font-mono text-[#7C8274] shrink-0 uppercase">{exp.format}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="trace-card overflow-hidden">
          {recentProjects.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#7C8274] space-y-3">
              <p>No research projects yet.</p>
              <Link to="/projects" className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs">
                Create Research Project
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#ECEEE7] dark:divide-white/5">
              {recentProjects.map((project) => {
                const count = reviews.filter((r) => r.projectId === project.id).length;
                return (
                  <button
                    key={project.id}
                    onClick={() => {
                      setActiveProjectId(project.id);
                      navigate('/project/overview');
                    }}
                    className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#F7F8F3] dark:hover:bg-white/5 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1C2217] dark:text-white truncate">
                        {project.name}
                      </div>
                      <div className="text-xs text-[#7C8274] truncate">
                        {project.businessName}
                        {project.geography ? ` · ${project.geography}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono text-[#5C6355] shrink-0">
                      <span>{count} reviews</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
