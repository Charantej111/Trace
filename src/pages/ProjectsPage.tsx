import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Archive, Trash2, ArrowRight, Pencil, X } from 'lucide-react';
import { useReviewLens } from '@/lib/reviewlens-store';
import { ResearchProject } from '@/modules/reviewlens/types';

export function ProjectsPage() {
  const navigate = useNavigate();
  const {
    projects,
    reviews,
    sources,
    createProject,
    updateProject,
    archiveProject,
    deleteProject,
    setActiveProjectId,
    addSourcesFromUrls,
  } = useReviewLens();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [extraLinks, setExtraLinks] = useState<string[]>(['']);

  const resetForm = () => {
    setName('');
    setBusinessName('');
    setWebsite('');
    setDescription('');
    setExtraLinks(['']);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (p: ResearchProject) => {
    setEditingId(p.id);
    setName(p.name);
    setBusinessName(p.businessName);
    setWebsite(p.website || '');
    setDescription(p.description || '');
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
    };

    if (editingId) {
      updateProject(editingId, payload);
      const validExtra = extraLinks.map((l) => l.trim()).filter(Boolean);
      if (validExtra.length > 0) {
        addSourcesFromUrls(editingId, validExtra);
      }
      resetForm();
    } else {
      const created = createProject(payload);
      const validExtra = extraLinks.map((l) => l.trim()).filter(Boolean);
      if (validExtra.length > 0) {
        addSourcesFromUrls(created.id, validExtra);
      }
      resetForm();
      navigate('/project/overview');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E7DF] dark:border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1C2217] dark:text-white">
            Research Projects
          </h1>
          <p className="text-xs text-[#6E7466] dark:text-[#A4AB9B] mt-1">
            Each project tracks one business or product and its review dataset.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="trace-btn-lime inline-flex items-center gap-1.5 px-4 py-2 text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Project
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="trace-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#1C2217] dark:text-white">
            {editingId ? 'Edit Research Project' : 'New Research Project'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-[#5C6355] dark:text-[#A4AB9B]">Project Name *</span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q4 App Review Audit"
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-[#5C6355] dark:text-[#A4AB9B]">Business / Product Name *</span>
              <input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Acme Mobile App"
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-medium text-[#5C6355] dark:text-[#A4AB9B]">Website (optional)</span>
              <input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white"
              />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-medium text-[#5C6355] dark:text-[#A4AB9B]">Description (optional)</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short context about the product or business."
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white"
              />
            </label>

            {/* Extra source / resource links */}
            <div className="md:col-span-2 space-y-2 pt-2 border-t border-[#ECEEE7] dark:border-white/8">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-[#1C2217] dark:text-white block">
                    Other Source Links (optional)
                  </span>
                  <span className="text-[11px] text-[#7C8274]">
                    Add any review URLs if available — Google Play, App Store, Google Maps, Trustpilot, Amazon, or other sites.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setExtraLinks((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#D8DBD1] dark:border-white/15 text-[11px] font-medium text-[#1C2217] dark:text-white hover:bg-[#F3F4EE] dark:hover:bg-white/10 shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  Add another source
                </button>
              </div>
              <div className="space-y-2">
                {extraLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={link}
                      onChange={(e) =>
                        setExtraLinks((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder={
                        idx === 0
                          ? 'https://play.google.com/store/apps/details?id=...'
                          : idx === 1
                          ? 'https://apps.apple.com/us/app/.../id...'
                          : 'https://www.trustpilot.com/review/...'
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-[#DCE0D5] dark:border-white/15 bg-white dark:bg-[#0F120D] text-[#1C2217] dark:text-white font-mono text-[11px]"
                    />
                    {extraLinks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setExtraLinks((prev) => prev.filter((_, i) => i !== idx))}
                        title="Remove link"
                        className="p-2 rounded-full text-[#7C8274] hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-3.5 py-1.5 rounded-full border border-[#D8DBD1] dark:border-white/15 text-xs font-medium text-[#5C6355] dark:text-[#A4AB9B]"
            >
              Cancel
            </button>
            <button type="submit" className="trace-btn-lime px-4 py-1.5 text-xs">
              {editingId ? 'Save Changes' : 'Create & Open Project'}
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="trace-card p-10 text-center space-y-2 border-dashed">
          <p className="text-sm font-medium text-[#1C2217] dark:text-white">No research projects yet</p>
          <p className="text-xs text-[#6E7466]">
            Create your first project to add review links, import files, and export clean datasets.
          </p>
        </div>
      ) : (
        <div className="trace-card overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-[#F4F5EF] dark:bg-white/5 border-b border-[#E5E7DF] dark:border-white/10 text-left text-[#6E7466]">
              <tr>
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Business / Product</th>
                <th className="px-4 py-3 font-medium">Sources</th>
                <th className="px-4 py-3 font-medium">Reviews</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEE7] dark:divide-white/5">
              {projects.map((p) => {
                const pSources = sources.filter((s) => s.projectId === p.id).length;
                const pReviews = reviews.filter((r) => r.projectId === p.id).length;
                return (
                  <tr key={p.id} className={p.archivedAt ? 'opacity-60' : ''}>
                    <td className="px-4 py-3 font-semibold text-[#1C2217] dark:text-white">
                      {p.name}
                      {p.archivedAt && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full bg-[#EFF0EA] dark:bg-white/10 text-[#6E7466]">
                          Archived
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#5C6355] dark:text-[#A4AB9B]">{p.businessName}</td>
                    <td className="px-4 py-3 font-mono text-[#5C6355] dark:text-[#A4AB9B]">{pSources}</td>
                    <td className="px-4 py-3 font-mono text-[#5C6355] dark:text-[#A4AB9B]">{pReviews}</td>
                    <td className="px-4 py-3 font-mono text-[#6E7466]">{p.createdAt.slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setActiveProjectId(p.id);
                            navigate('/project/overview');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#D8DBD1] dark:border-white/15 text-[#1C2217] dark:text-white hover:bg-[#F3F4EE] dark:hover:bg-white/10"
                        >
                          Open <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleEdit(p)}
                          title="Edit project"
                          className="p-1.5 rounded-full text-[#6E7466] hover:bg-[#F3F4EE] dark:hover:bg-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => archiveProject(p.id)}
                          title={p.archivedAt ? 'Unarchive' : 'Archive'}
                          className="p-1.5 rounded-full text-[#6E7466] hover:bg-[#F3F4EE] dark:hover:bg-white/10"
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
                          className="p-1.5 rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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
