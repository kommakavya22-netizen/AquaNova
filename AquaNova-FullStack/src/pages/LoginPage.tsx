import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, Shield, User, Wrench } from 'lucide-react';
import { useAquaNova } from '../context/AquaNovaContext';
import { AquaNovaMark } from '../components/common/StatusDisplay';
import { UserRole } from '../types/aquanova';

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  subtitle: string;
  email: string;
  password: string;
  icon: React.ReactNode;
}[] = [
  {
    role: 'CITIZEN',
    title: 'Citizen / Reporter',
    subtitle: 'Submit water loss reports with map pin & track repair timeline',
    email: 'citizen@aquanova.org',
    password: 'citizen123',
    icon: <User className="w-5 h-5 text-[#00B4D8]" />,
  },
  {
    role: 'COORDINATOR',
    title: 'Service Coordinator / Admin',
    subtitle: 'Manage priorities, detect duplicates, assign crews & view live map',
    email: 'coordinator@aquanova.org',
    password: 'admin123',
    icon: <Shield className="w-5 h-5 text-[#00D6B5]" />,
  },
  {
    role: 'TECHNICIAN',
    title: 'Field Technician',
    subtitle: 'Accept work orders, log inspections & upload repair evidence',
    email: 'technician@aquanova.org',
    password: 'tech123',
    icon: <Wrench className="w-5 h-5 text-[#00B4D8]" />,
  },
];

const SECONDARY_DEMO_ACCOUNTS: {
  id: string;
  fullName: string;
  role: UserRole;
  email: string;
  password: string;
}[] = [
  {
    id: 'usr-cit-2',
    fullName: 'David Okafor',
    role: 'CITIZEN',
    email: 'david.okafor@aquanova.org',
    password: 'citizen123',
  },
  {
    id: 'usr-tech-2',
    fullName: 'Priya Nair',
    role: 'TECHNICIAN',
    email: 'priya.tech@aquanova.org',
    password: 'tech123',
  },
  {
    id: 'usr-tech-3',
    fullName: 'Carlos Mendez',
    role: 'TECHNICIAN',
    email: 'carlos.tech@aquanova.org',
    password: 'tech123',
  },
  {
    id: 'usr-tech-4',
    fullName: 'Hannah Sato',
    role: 'TECHNICIAN',
    email: 'hannah.tech@aquanova.org',
    password: 'tech123',
  },
];

export const LoginPage: React.FC = () => {
  const { login, addToast } = useAquaNova();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next');

  const [selectedRole, setSelectedRole] = useState<UserRole>('COORDINATOR');
  const [email, setEmail] = useState('coordinator@aquanova.org');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const routeForRole = (role: UserRole) => {
    if (nextPath && nextPath.startsWith(`/${role.toLowerCase()}`)) {
      return nextPath;
    }
    if (role === 'COORDINATOR') return '/coordinator';
    if (role === 'TECHNICIAN') return '/technician';
    return '/citizen';
  };

  const handleSelectPreset = (card: (typeof ROLE_CARDS)[number]) => {
    setSelectedRole(card.role);
    setEmail(card.email);
    setPassword(card.password);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (!result.user) {
        setError(result.error || 'Invalid credentials. Use one of the demo role accounts below.');
        return;
      }
      addToast({
        type: 'success',
        title: `Signed in as ${result.user.fullName}`,
        message: `Role: ${result.user.role}`,
      });
      navigate(routeForRole(result.user.role));
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstantLogin = async (userEmail: string, userPassword: string) => {
    if (submitting) return;
    setError('');
    setEmail(userEmail);
    setPassword(userPassword);
    setSubmitting(true);
    try {
      const result = await login(userEmail, userPassword);
      if (!result.user) {
        setError(result.error || 'Unable to sign in with this account.');
        return;
      }
      addToast({
        type: 'success',
        title: `Signed in as ${result.user.fullName}`,
        message: `Role: ${result.user.role}`,
      });
      navigate(routeForRole(result.user.role));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FB] flex flex-col">
      <header className="h-16 bg-white border-b border-[#DCE6EE] px-4 sm:px-6 flex items-center justify-between">
        <Link to="/">
          <AquaNovaMark />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#152D3C] hover:text-[#00B4D8]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Role Selection & Credentials */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#071B2B]">
              AquaNova Role Access Portal
            </h1>
            <p className="text-sm text-[#152D3C]/75 mt-1.5">
              Select a municipal role to test Citizen reporting, Service Coordinator triage &amp; live
              mapping, or Field Technician repair completion.
            </p>
          </div>

          <div className="space-y-3">
            {ROLE_CARDS.map((card) => {
              const active = selectedRole === card.role;
              return (
                <div
                  key={card.role}
                  className={`bg-white border rounded-xl p-4 transition-colors ${
                    active ? 'border-[#00B4D8] ring-2 ring-[#00B4D8]/20' : 'border-[#DCE6EE]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div
                      className="flex items-start gap-3 cursor-pointer flex-1"
                      onClick={() => handleSelectPreset(card)}
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#071B2B] flex items-center justify-center shrink-0">
                        {card.icon}
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-[#071B2B]">
                          {card.title}
                        </h2>
                        <p className="text-xs text-[#152D3C]/75 mt-0.5">{card.subtitle}</p>
                        <p className="font-mono text-xs text-slate-500 mt-1.5">
                          {card.email} · {card.password}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleInstantLogin(card.email, card.password)}
                      className="px-3.5 py-2 rounded-lg bg-[#071B2B] text-white text-xs font-semibold hover:bg-[#102C40] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      Enter as {card.role.charAt(0) + card.role.slice(1).toLowerCase()}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Additional Technician / Citizen accounts */}
          <div className="bg-white border border-[#DCE6EE] rounded-xl p-4">
            <p className="text-xs font-semibold text-[#071B2B] mb-2">
              Additional Seeded Accounts (Verify Multi-User Isolation)
            </p>
            <div className="flex flex-wrap gap-2">
              {SECONDARY_DEMO_ACCOUNTS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleInstantLogin(u.email, u.password)}
                  className="px-3 py-1.5 rounded-lg border border-[#DCE6EE] bg-[#F4F8FB] hover:border-[#00B4D8] text-[#071B2B] text-xs font-medium transition-colors disabled:opacity-60"
                >
                  {u.fullName} ({u.role})
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Standard Login Form */}
        <div className="lg:col-span-5 bg-white border border-[#DCE6EE] rounded-2xl p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <KeyRound className="w-5 h-5 text-[#00B4D8]" />
            <h2 className="font-display text-lg font-bold text-[#071B2B]">Sign In</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                placeholder="name@aquanova.org"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B2B] mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE6EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B4D8]"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-[#DC2626] bg-[#DC2626]/8 border border-[#DC2626]/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#00B4D8] text-[#071B2B] font-semibold text-sm hover:bg-[#00D6B5] transition-colors disabled:opacity-60"
            >
              {submitting ? 'Signing In...' : 'Sign In to Workspace'}
            </button>
          </form>

          <p className="text-xs text-slate-500 mt-5 leading-relaxed">
            Authenticated via Spring Security + BCrypt + JWT Bearer tokens against the AquaNova
            REST API.
          </p>
        </div>
      </main>
    </div>
  );
};
