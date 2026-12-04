import { useEffect, useState } from 'react';
import { useEventHub } from '../context/EventHubContext';
import { ApiError } from '../lib/api';

export function AuthPage() {
  const { theme, toggleTheme, navigate, login, forgotPassword, resetPassword, showToast } =
    useEventHub();

  const [panel, setPanel] = useState<'login' | 'forgot' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tokenParam = params.get('token');
      if (tokenParam) {
        setResetToken(tokenParam);
        setPanel('reset');
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setLoginError('Please enter your university email and password.');
      return;
    }
    setLoginError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      showToast(`Welcome back, ${loggedIn.fullName}`);
      if (loggedIn.role === 'SUPERUSER') navigate('admin');
      else if (loggedIn.role === 'ORGANIZER') navigate('organizer');
      else navigate('participant');
    } catch (err) {
      setLoginError(
        err instanceof ApiError ? err.message : 'Unable to sign in. Please verify your credentials.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setSubmitting(true);
    try {
      const res = await forgotPassword(forgotEmail.trim());
      setForgotMessage(res.message);
      showToast('Password reset instructions processed');
    } catch (err) {
      setForgotMessage(err instanceof ApiError ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetToken.trim()) {
      setResetError('Please enter your password reset token.');
      return;
    }
    if (newPass.length < 8 || newPass !== confirmNewPass) {
      setResetError('Passwords must match and be at least 8 characters.');
      return;
    }
    setResetError(null);
    setSubmitting(true);
    try {
      await resetPassword(resetToken.trim(), newPass, confirmNewPass);
      showToast('Password updated. Please sign in with your new password.');
      setNewPass('');
      setConfirmNewPass('');
      setPanel('login');
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : 'Password reset failed.');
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

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg bg-light-surface-card dark:bg-dark-surface-card border border-light-outline dark:border-dark-outline p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              Campus Single Sign-On
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Sign in to EventHub
            </h1>
            <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
              Access your bookings, verified QR passes, organizer tools, or governance console.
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
                <span className="font-label text-label-md">University Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md focus:border-brand-violet focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Password</span>
                <div className="relative flex items-center">
                  <input
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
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
                  {loginError}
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
                  <span>Keep session active</span>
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
                disabled={submitting}
                className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          {/* Forgot Password */}
          {panel === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4" noValidate>
              <p className="font-body text-body-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary">
                Enter your university email to receive a time-limited password reset token.
              </p>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Email address</span>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
              {forgotMessage && (
                <div className="p-3 rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline text-body-md">
                  {forgotMessage}
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setPanel('login')}
                  className="font-label text-label-md text-light-secondary dark:text-dark-secondary cursor-pointer"
                >
                  Back to Login
                </button>
                <button
                  type="button"
                  onClick={() => setPanel('reset')}
                  className="font-label text-label-md text-light-on-surface-secondary dark:text-dark-on-surface-secondary hover:underline cursor-pointer"
                >
                  Have a reset token?
                </button>
              </div>
            </form>
          )}

          {/* Reset Password */}
          {panel === 'reset' && (
            <form onSubmit={handleResetSubmit} className="flex flex-col gap-4" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md">Reset Token</span>
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="rounded bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline px-3.5 py-2.5 text-body-md"
                />
              </label>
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
              {resetError && (
                <div role="alert" className="text-body-md text-error">
                  {resetError}
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Updating...' : 'Update Password'}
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
        </div>
      </main>
    </div>
  );
}
