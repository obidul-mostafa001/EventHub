import { useState } from 'react';
import { useEventHub } from '../context/EventHubContext';

export function AuthPage() {
  const { theme, toggleTheme, navigate, switchRole, showToast } = useEventHub();
  const [panel, setPanel] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('tariq.mansoor@university.edu');
  const [password, setPassword] = useState('demo1234');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loginError, setLoginError] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setLoginError(true);
      return;
    }
    setLoginError(false);
    switchRole('participant', true);
    showToast('Signed in as Participant (Demo)');
    navigate('participant');
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Password reset link simulated (Demo)');
    setPanel('reset');
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8 || newPass !== confirmNewPass) {
      showToast('Ensure new passwords match and are at least 8 characters');
      return;
    }
    showToast('Demo password updated');
    setPanel('login');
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

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              Frontend Demo Authentication
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Access EventHub
            </h1>
            <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Simulated client-side login and role preview. Not backed by server authentication.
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
              aria-selected={panel === 'login'}
              onClick={() => setPanel('login')}
              className={`py-1.5 rounded font-label text-label-sm cursor-pointer ${
                panel === 'login'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-secondary dark:text-dark-on-surface-secondary'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              onClick={() => navigate('signup')}
              className="py-1.5 rounded font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary text-center hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              Sign Up
            </button>
          </div>

          {/* Login Form */}
          {panel === 'login' && (
            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Email or username</span>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tariq.mansoor@university.edu"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md focus:border-brand-violet focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Password</span>
                <div className="relative flex items-center">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 pr-10 text-body-md focus:border-brand-violet focus:outline-none"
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
              {loginError && (
                <div role="alert" className="text-body-md text-error">
                  Please enter both email/username and a password (min 6 characters).
                </div>
              )}
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-light-outline dark:border-dark-outline text-brand-violet"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setPanel('forgot')}
                  className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 cursor-pointer"
              >
                Sign In (Demo)
              </button>
            </form>
          )}

          {/* Forgot Password */}
          {panel === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4" noValidate>
              <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                Enter your university email to simulate sending a password reset link.
              </p>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Email address</span>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="tariq@university.edu"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
              >
                Send Reset Link (Demo)
              </button>
              <button
                type="button"
                onClick={() => setPanel('login')}
                className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
              >
                Back to Login
              </button>
            </form>
          )}

          {/* Reset Password */}
          {panel === 'reset' && (
            <form onSubmit={handleResetSubmit} className="flex flex-col gap-4" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">New Password</span>
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Confirm New Password</span>
                <input
                  type="password"
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  placeholder="Re-enter password"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
              >
                Update Password (Demo)
              </button>
            </form>
          )}

          {/* Quick Demo Role Switcher */}
          <div className="pt-4 border-t border-light-outline dark:border-dark-outline flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Quick Demo Role Preview
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  switchRole('participant', true);
                  navigate('participant');
                }}
                className="text-center py-2 rounded border border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm hover:border-brand-violet cursor-pointer"
              >
                Participant
              </button>
              <button
                type="button"
                onClick={() => {
                  switchRole('organizer', true);
                  navigate('organizer');
                }}
                className="text-center py-2 rounded border border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm hover:border-brand-violet cursor-pointer"
              >
                Organizer
              </button>
              <button
                type="button"
                onClick={() => {
                  switchRole('admin', true);
                  navigate('admin');
                }}
                className="text-center py-2 rounded border border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-sm hover:border-brand-violet cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
