import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { getApiError } from '../api/client';
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  Sparkles,
  Eye,
  EyeOff,
  Sun,
  Moon,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

function AuthLayout({ title, subtitle, children }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="relative grid min-h-screen bg-canvas transition-colors duration-200 dark:bg-obsidian-950 lg:grid-cols-2">
      {/* Top-right Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="fixed right-5 top-5 z-30 flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200/90 bg-white/80 text-gray-600 shadow-card backdrop-blur-md transition-all hover:bg-white hover:text-gray-900 active:scale-95 dark:border-obsidian-700 dark:bg-obsidian-850/90 dark:text-gray-300 dark:hover:bg-obsidian-800 dark:hover:text-white"
      >
        {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Left Visual Showcase Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-gray-200/80 bg-white p-12 dark:border-obsidian-700 dark:bg-obsidian-900 lg:flex">
        {/* Abstract Animated Gradient & Geometric Background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-accent-500/10 blur-3xl animate-float-slow dark:bg-accent-500/15" />
          <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-400/10 blur-3xl animate-float-slow dark:bg-indigo-500/10" />
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.4] dark:opacity-[0.14]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="auth-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.6"
                  className="text-gray-200 dark:text-obsidian-700"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-grid)" />
          </svg>
          {/* Floating geometric ring */}
          <motion.svg
            animate={{ y: [0, -10, 0], rotate: [0, 6, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            viewBox="0 0 140 140"
            className="absolute right-14 top-16 h-28 w-28 text-accent-500/15 dark:text-accent-400/15"
            fill="none"
          >
            <rect x="20" y="20" width="100" height="100" rx="24" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="70" cy="70" r="24" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
          </motion.svg>
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent-500 to-accent-700 text-sm font-bold text-white shadow-sm">
            C
          </span>
          <span className="text-base font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            CollabSpace
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 max-w-md space-y-6"
        >
          <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white/90 px-3 py-1 text-xs font-medium text-gray-600 shadow-card dark:border-obsidian-700 dark:bg-obsidian-850 dark:text-gray-300">
            <Sparkles className="h-3.5 w-3.5 text-accent-600 dark:text-accent-400" />
            Built for teams, hackathons & campus operations
          </div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-gray-900 dark:text-gray-100">
            Structured collaboration without the noise.
          </h1>
          <p className="text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            Organize workspaces, ship projects on minimalist Kanban boards, track subtasks, and keep
            technical and non-technical teams aligned in one calm workspace.
          </p>

          {/* Interactive-style Product Preview Card */}
          <div className="rounded-2xl border border-gray-200/90 bg-canvas/90 p-5 shadow-card backdrop-blur-sm dark:border-obsidian-700 dark:bg-obsidian-850/90 dark:shadow-card-dark space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                NexusHack 2026 • Sprint
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                78% Complete
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-obsidian-700">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '78%' }}
                transition={{ duration: 0.9, delay: 0.2, ease: 'easeOut' }}
                className="h-full rounded-full bg-accent-600 dark:bg-accent-400"
              />
            </div>
            <div className="space-y-2 pt-1">
              {[
                { code: 'NEX-3', title: 'Live mentor help-queue board', status: 'In Progress' },
                { code: 'OPS-1', title: 'Auditorium power & mesh Wi-Fi', status: 'In Progress' },
                { code: 'NEX-1', title: 'Team registration & GitHub OAuth', status: 'Completed' },
              ].map((item) => (
                <div
                  key={item.code}
                  className="flex items-center justify-between rounded-lg border border-gray-200/70 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        item.status === 'Completed'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-accent-600 dark:text-accent-400'
                      }`}
                    />
                    <span className="font-mono text-[11px] text-gray-400">{item.code}</span>
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      {item.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-gray-400 dark:text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" /> Role-based workspaces
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> JWT secured
          </span>
          <span>Kanban + Analytics</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm space-y-6"
        >
          <div className="flex items-center gap-2 lg:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-accent-500 to-accent-700 text-xs font-bold text-white">
              C
            </span>
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              CollabSpace
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {title}
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
          </div>

          {children}
        </motion.div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await login(email, password);
      toast('Welcome back to CollabSpace.', 'success');
      navigate('/');
    } catch (err) {
      const msg = getApiError(err, 'Invalid credentials.');
      setErrorMsg(msg);
      toast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await demoLogin('aarav@collabspace.io');
      toast('Signed in with demo workspace account.', 'success');
      navigate('/');
    } catch (err) {
      const msg = getApiError(err, 'Demo login unavailable.');
      setErrorMsg(msg);
      toast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to CollabSpace"
      subtitle="Enter your credentials to access your team workspaces."
    >
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Email address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@team.com"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 transition-colors hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-2.5"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200 dark:border-obsidian-700" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-canvas px-2 text-[11px] text-gray-400 dark:bg-obsidian-950 dark:text-gray-500">
            or try instantly
          </span>
        </div>
      </div>

      <motion.button
        whileTap={{ scale: 0.985 }}
        type="button"
        onClick={handleDemo}
        disabled={submitting}
        className="btn-secondary w-full py-2.5"
      >
        Explore Demo Account (Aarav Mehta)
      </motion.button>

      <p className="text-center text-xs text-gray-500 dark:text-gray-400">
        New to CollabSpace?{' '}
        <Link
          to="/signup"
          className="font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

export function SignupPage() {
  const { signup } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await signup({ name, title, email, password });
      toast('Account created! Welcome to CollabSpace.', 'success');
      navigate('/');
    } catch (err) {
      const msg = getApiError(err, 'Could not create account.');
      setErrorMsg(msg);
      toast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start collaborating with your team in under a minute."
    >
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Full name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Priya Sharma"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Role / Title{' '}
            <span className="font-normal text-gray-400 dark:text-gray-500">(optional)</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Hackathon Lead, Designer"
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Work or campus email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="priya@university.edu"
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="input-field pr-10"
              minLength={6}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 transition-colors hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <motion.button
          whileTap={{ scale: 0.985 }}
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-2.5"
        >
          {submitting ? 'Creating account...' : 'Create account'}
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </form>

      <p className="text-center text-xs text-gray-500 dark:text-gray-400">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
