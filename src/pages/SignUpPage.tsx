import { useState } from 'react';
import { useEventHub } from '../context/EventHubContext';
import { ApiError } from '../lib/api';

export function SignUpPage() {
  const { theme, toggleTheme, navigate, register, showToast } = useEventHub();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [batch, setBatch] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [wantsOrganizer, setWantsOrganizer] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgReason, setOrgReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !email.trim() ||
      !mobile.trim() ||
      !batch.trim() ||
      password.length < 8 ||
      password !== confirm
    ) {
      setError('Please complete all required fields and ensure passwords match (minimum 8 characters).');
      return;
    }
    if (wantsOrganizer && !orgName.trim()) {
      setError('Please enter your Club, Society, or Department name to apply as an Organizer.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        department,
        batch: batch.trim(),
        password,
        confirmPassword: confirm,
        wantsOrganizer,
        clubName: wantsOrganizer ? orgName.trim() : undefined,
        reason: wantsOrganizer ? orgReason.trim() || `Organizer application for ${orgName.trim()}` : undefined,
      });

      if (res.organizerRequest) {
        showToast(
          'Participant account created. Your Organizer request is pending Superuser review.',
        );
      } else {
        showToast('Participant account created successfully');
      }
      navigate('participant');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to register account. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased flex flex-col justify-between">
      <header className="border-b border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-8 h-8 rounded bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                event_available
              </span>
            </div>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              EventHub
            </span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              Campus Registration
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Create EventHub Account
            </h1>
            <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Sign up with your campus profile and optionally apply for Organizer privileges.
            </p>
          </div>

          {/* Mode Tabs */}
          <div
            role="tablist"
            className="grid grid-cols-2 gap-1 p-1 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline"
          >
            <button
              type="button"
              role="tab"
              onClick={() => navigate('auth')}
              className="py-1.5 rounded font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-center hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              Login
            </button>
            <span
              role="tab"
              aria-selected="true"
              className="py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm text-center"
            >
              Sign Up
            </span>
          </div>

          {/* Sign Up Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md">Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Tariq Al-Mansoor"
                className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">University Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tariq.mansoor@university.edu"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Mobile Number</span>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+1 (555) 234-8910"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Department</span>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                >
                  <option value="Computer Science">Computer Science</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                  <option value="Data Science & AI">Data Science &amp; AI</option>
                  <option value="Business Administration">Business Administration</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Batch</span>
                <input
                  type="text"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  placeholder="e.g. 2026"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Password</span>
                <div className="relative flex items-center">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 pr-10 text-body-md"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label="Show or hide password"
                    className="absolute right-3 text-light-on-surface-secondary dark:text-dark-on-surface-secondary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {showPass ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Confirm Password</span>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat password"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
            </div>

            {/* Organizer Role Request Toggle */}
            <div className="rounded-md bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Do you want to apply as an Organizer?
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                    New accounts always start with Participant access; Organizer privileges activate
                    once approved by a Superuser.
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWantsOrganizer(false)}
                  className={`py-2 px-3 rounded border font-label text-label-sm flex items-center justify-center gap-1.5 cursor-pointer ${
                    !wantsOrganizer
                      ? 'border-brand-violet bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    person
                  </span>
                  <span>No · Participant</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWantsOrganizer(true)}
                  className={`py-2 px-3 rounded border font-label text-label-sm flex items-center justify-center gap-1.5 cursor-pointer ${
                    wantsOrganizer
                      ? 'border-brand-violet bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline dark:border-dark-outline bg-light-surface-card dark:bg-dark-surface-card text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    event_note
                  </span>
                  <span>Yes · Apply as Organizer</span>
                </button>
              </div>
              {wantsOrganizer && (
                <div className="flex flex-col gap-2.5 pt-1">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Club, Society, or Department Name
                    </span>
                    <input
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Computer Science Society"
                      className="rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm">
                      Brief Purpose / Planned Events
                    </span>
                    <input
                      type="text"
                      value={orgReason}
                      onChange={(e) => setOrgReason(e.target.value)}
                      placeholder="e.g. Monthly technical workshops & campus hackathon"
                      className="rounded bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline px-3 py-2 text-body-md"
                    />
                  </label>
                </div>
              )}
            </div>

            {error && (
              <div role="alert" className="text-body-md text-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg mt-1 cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="pt-4 border-t border-light-outline dark:border-dark-outline flex items-center justify-between gap-2">
            <span className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Already registered?
            </span>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
            >
              Back to Login →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
