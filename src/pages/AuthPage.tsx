import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth-context';

export function AuthPage() {
  const navigate = useNavigate();
  const { isConfigured, signIn, signUp, user, signOut } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isConfigured) {
    return (
      <div className="max-w-md mx-auto py-12 space-y-4">
        <div className="p-6 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-3 text-xs">
          <h1 className="text-base font-semibold text-slate-900 dark:text-white">Local Workspace Mode</h1>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Supabase authentication is not configured in this environment. Set{' '}
            <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to enable account sign-in and cloud sync.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
          >
            Continue to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="max-w-md mx-auto py-12">
        <div className="p-6 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-4 text-xs">
          <h1 className="text-base font-semibold text-slate-900 dark:text-white">Signed In</h1>
          <p className="text-slate-600 dark:text-slate-300">
            Account: <span className="font-mono">{user.email}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/')}
              className="px-3.5 py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
            >
              Open Dashboard
            </button>
            <button
              onClick={() => signOut()}
              className="px-3.5 py-2 rounded-md border border-slate-300 dark:border-white/15 font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    if (mode === 'signin') {
      const res = await signIn(email.trim(), password);
      if (res.error) setError(res.error);
      else navigate('/');
    } else {
      const res = await signUp(email.trim(), password, fullName.trim() || undefined);
      if (res.error) setError(res.error);
      else setMessage('Account created. Check your email if confirmation is required.');
    }
    setSubmitting(false);
  };

  return (
    <div className="max-w-md mx-auto py-12">
      <form
        onSubmit={handleSubmit}
        className="p-6 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151B] space-y-4 text-xs"
      >
        <div>
          <h1 className="text-base font-semibold text-slate-900 dark:text-white">
            {mode === 'signin' ? 'Sign in to ReviewLens' : 'Create a ReviewLens account'}
          </h1>
          <p className="text-slate-500 mt-0.5">
            Access your research projects, sources, and exported datasets securely.
          </p>
        </div>

        {error && (
          <div className="p-2.5 rounded border border-rose-200 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/50">
            {error}
          </div>
        )}
        {message && (
          <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
            {message}
          </div>
        )}

        {mode === 'signup' && (
          <label className="block space-y-1">
            <span className="font-medium text-slate-700 dark:text-slate-300">Full Name</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E]"
            />
          </label>
        )}

        <label className="block space-y-1">
          <span className="font-medium text-slate-700 dark:text-slate-300">Email</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-medium text-slate-700 dark:text-slate-300">Password</span>
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0B0C0E]"
          />
        </label>

        <button
          disabled={submitting}
          type="submit"
          className="w-full py-2 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium disabled:opacity-50"
        >
          {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>

        <div className="text-center text-slate-500">
          {mode === 'signin' ? (
            <button type="button" onClick={() => setMode('signup')} className="underline">
              Need an account? Sign up
            </button>
          ) : (
            <button type="button" onClick={() => setMode('signin')} className="underline">
              Already have an account? Sign in
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
