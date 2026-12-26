import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Archive, Trash2, ArrowRight, Pencil } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { ResearchProject } from '@/modules/reviewlens/types';

export function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, reviews, sources, createProject, updateProject, archiveProject, deleteProject, setActiveProjectId } =
    useReviewLens();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [industry, setIndustry] = useState('');
  const [geography, setGeography] = useState('');
  const [researchObjective, setResearchObjective] = useState('');

  const resetForm = () => {
    setName('');
    setBusinessName('');
    setWebsite('');
    setDescription('');
    setIndustry('');
    setGeography('');
    setResearchObjective('');
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (p: ResearchProject) => {
    setEditingId(p.id);
    setName(p.name);
    setBusinessName(p.businessName);
    setWebsite(p.website || '');
    setDescription(p.description || '');
    setIndustry(p.industry || '');
    setGeography(p.geography || '');
    setResearchObjective(p.researchObjective || '');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !businessName.trim()) return;

    const payload = {
      name: name.trim(),
      businessName: businessName.trim(),
      website: website.trim() || undefined,
      description: description.trim() || undefined,
      industry: industry.trim() || undefined,
      geography: geography.trim() || undefined,
      researchObjective: researchObjective.trim() || undefined,
    };

    if (editingId) {
      updateProject(editingId, payload);
      resetForm();
    } else {
      createProject(payload);
      resetForm();
      navigate('/project/overview');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Research Projects
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Each project tracks one business or product research exercise and its standardized review dataset.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:opacity-90"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Project
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {editingId ? 'Edit Research Project' : 'New Research Project'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Project Name *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q4 Competitor Review Audit"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Business / Product Name *</span>
              <input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Acme Mobile App"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Website</span>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Industry</span>
              <input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. FinTech, Hospitality, SaaS"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Geography</span>
              <input
                value={geography}
                onChange={(e) => setGeography(e.target.value)}
                placeholder="e.g. United States, Dubai, Global"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Research Objective</span>
              <input
                value={researchObjective}
                onChange={(e) => setResearchObjective(e.target.value)}
                placeholder="e.g. Collect and compare checkout feedback across stores"
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context about the business or product to guide source discovery."
                className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-white"
              />
            </label>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
            >
              {editingId ? 'Save Changes' : 'Create & Open Project'}
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="p-10 rounded-lg border border-dashed border-slate-300 dark:border-white/15 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No research projects yet</p>
          <p className="text-xs text-slate-500">
            Create your first project to enter business context, add review URLs, import files, and export clean datasets.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Project</th>
                <th className="px-4 py-2.5 font-medium">Business / Product</th>
                <th className="px-4 py-2.5 font-medium">Geography</th>
                <th className="px-4 py-2.5 font-medium">Sources</th>
                <th className="px-4 py-2.5 font-medium">Reviews</th>
                <th className="px-4 py-2.5 font-medium">Created</th>
                <th className="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {projects.map((p) => {
                const pSources = sources.filter((s) => s.projectId === p.id).length;
                const pReviews = reviews.filter((r) => r.projectId === p.id).length;
                return (
                  <tr key={p.id} className={p.archivedAt ? 'opacity-60' : ''}>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {p.name}
                      {p.archivedAt && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-500">
                          Archived
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.businessName}</td>
                    <td className="px-4 py-3 text-slate-500">{p.geography || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{pSources}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{pReviews}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{p.createdAt.slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setActiveProjectId(p.id);
                            navigate('/project/overview');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10"
                        >
                          Open <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleEdit(p)}
                          title="Edit project"
                          className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => archiveProject(p.id)}
                          title={p.archivedAt ? 'Unarchive' : 'Archive'}
                          className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete project "${p.name}" and all its sources and reviews?`)) {
                              deleteProject(p.id);
                            }
                          }}
                          title="Delete project"
                          className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
