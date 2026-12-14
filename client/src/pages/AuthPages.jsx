import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../api/client';
import { ArrowRight, CheckCircle2, Layers, Sparkles } from 'lucide-react';

function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-2">
      {/* Left Minimalist Brand Showcase */}
      <div className="hidden flex-col justify-between border-r border-gray-200/80 bg-white p-12 lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-600 text-sm font-bold text-white shadow-sm">
            C
          </span>
          <span className="text-base font-semibold tracking-tight text-gray-900">CollabSpace</span>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
            <Sparkles className="h-3.5 w-3.5 text-accent-600" />
            Built for teams, hackathons & campus operations
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-gray-900 leading-tight">
            Structured collaboration without the noise.
          </h1>
          <p className="text-sm leading-relaxed text-gray-500">
            Organize workspaces, ship projects on minimalist Kanban boards, track subtasks, and keep
            technical and non-technical teams aligned in one calm workspace.
          </p>

          {/* Subtle product preview card */}
          <div className="rounded-2xl border border-gray-200/90 bg-canvas p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-800">NexusHack 2026 • Sprint</span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                78% Complete
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
              <div className="h-full w-[78%] rounded-full bg-accent-600" />
            </div>
            <div className="space-y-2 pt-1">
              {[
                { code: 'NEX-3', title: 'Live mentor help-queue board', status: 'In Progress' },
                { code: 'OPS-1', title: 'Auditorium power & mesh Wi-Fi', status: 'In Progress' },
                { code: 'NEX-1', title: 'Team registration & GitHub OAuth', status: 'Completed' },
              ].map((item) => (
                <div
                  key={item.code}
                  className="flex items-center justify-between rounded-lg border border-gray-200/70 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        item.status === 'Completed' ? 'text-emerald-600' : 'text-accent-600'
                      }`}
                    />
                    <span className="font-mono text-[11px] text-gray-400">{item.code}</span>
                    <span className="font-medium text-gray-800">{item.title}</span>
                  </div>
                  <span className="text-[11px] text-gray-400">{item.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" /> Role-based workspaces
          </span>
          <span>Kanban + Checklists + Analytics</span>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-6 animate-fade-in">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-600 text-xs font-bold text-white">
              C
            </span>
            <span className="text-sm font-semibold text-gray-900">CollabSpace</span>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900">{title}</h2>
            <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          </div>

          {children}
        </div>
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
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast('Welcome back to CollabSpace.', 'success');
      navigate('/');
    } catch (err) {
      toast(getApiError(err, 'Invalid credentials.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setSubmitting(true);
    try {
      await demoLogin('aarav@collabspace.io');
      toast('Signed in with demo workspace account.', 'success');
      navigate('/');
    } catch (err) {
      toast(getApiError(err, 'Demo login unavailable.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to CollabSpace"
      subtitle="Enter your credentials to access your team workspaces."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700">Email address</label>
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
          <label className="mb-1.5 block text-xs font-medium text-gray-700">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="input-field"
            required
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
          {submitting ? 'Signing in...' : 'Sign in'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-canvas px-2 text-[11px] text-gray-400">or try instantly</span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDemo}
        disabled={submitting}
        className="btn-secondary w-full py-2.5"
      >
        Explore Demo Account (Aarav Mehta)
      </button>

      <p className="text-center text-xs text-gray-500">
        New to CollabSpace?{' '}
        <Link to="/signup" className="font-medium text-accent-600 hover:text-accent-700">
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
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signup({ name, title, email, password });
      toast('Account created! Welcome to CollabSpace.', 'success');
      navigate('/');
    } catch (err) {
      toast(getApiError(err, 'Could not create account.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start collaborating with your team in under a minute."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-700">Full name</label>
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
          <label className="mb-1.5 block text-xs font-medium text-gray-700">
            Role / Title <span className="font-normal text-gray-400">(optional)</span>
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
          <label className="mb-1.5 block text-xs font-medium text-gray-700">Work or campus email</label>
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
          <label className="mb-1.5 block text-xs font-medium text-gray-700">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="input-field"
            minLength={6}
            required
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
          {submitting ? 'Creating account...' : 'Create account'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <p className="text-center text-xs text-gray-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-accent-600 hover:text-accent-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
