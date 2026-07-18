import { useState, useEffect, FormEvent } from 'react';
import { User } from '../types';
import { Lock, Shield, ArrowRight, Loader2, UserCheck, Hash, GraduationCap, Eye, EyeOff, AlertTriangle, Database } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
}

export const BATCHES = [
  'Batch-11',
  'Batch-12',
  'Batch-13',
  'Batch-14',
  'Batch-15',
  'Batch-16'
];

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [username, setUsername] = useState<string>('');
  const [studentId, setStudentId] = useState<string>('');
  const [batch, setBatch] = useState<string>('Batch-14');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [dbMode, setDbMode] = useState<'supabase' | 'local' | null>(null);
  const [supabaseError, setSupabaseError] = useState<string>('');

  useEffect(() => {
    const checkDbStatus = async () => {
      try {
        const response = await fetch('/api/auth/db-status');
        if (response.ok) {
          const result = await response.json();
          setDbMode(result.dbMode);
          if (result.supabaseError) {
            setSupabaseError(result.supabaseError);
          }
        }
      } catch (e) {
        console.warn('Failed to query database connection mode status:', e);
      }
    };
    checkDbStatus();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setIsLoading(true);

    const trimmedUser = username.trim();
    const trimmedStudentId = studentId.trim();

    if (!trimmedUser) {
      setErrorMsg('Please enter your username.');
      setIsLoading(false);
      return;
    }
    if (!batch) {
      setErrorMsg('Please select your academic Batch.');
      setIsLoading(false);
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      setIsLoading(false);
      return;
    }

    try {
      const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          student_id: trimmedStudentId,
          batch,
          password,
          rememberMe: !isSignUp && rememberMe
        })
      });

      const text = await response.text();
      let result: any = {};
      try {
        result = text ? JSON.parse(text) : {};
      } catch (e) {
        if (!response.ok) {
          throw new Error(`Server returned error (${response.status}): ${text.substring(0, 100) || response.statusText}`);
        } else {
          throw new Error('Server returned an invalid response.');
        }
      }

      if (!response.ok) {
        throw new Error(result.error || 'Authentication failed. Please check your credentials.');
      }

      if (result.user) {
        if (isSignUp) {
          setInfoMsg('Account registered successfully! Logging you in...');
          setTimeout(() => {
            onLoginSuccess(result.user);
          }, 1500);
        } else {
          onLoginSuccess(result.user);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during authentication. Please verify your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestEntry = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error('Failed to establish Guest mode session.');
      }

      const result = await response.json();
      if (result.user) {
        setInfoMsg('Entering under guest authorization (view-only)...');
        setTimeout(() => {
          onLoginSuccess(result.user);
        }, 1200);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred. Please verify your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Brand/Information Panel */}
        <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
          <div className="inline-flex h-12 w-12 rounded-xl bg-indigo-600 items-center justify-center font-display font-extrabold text-white text-2xl shadow-md shadow-indigo-100 mx-auto lg:mx-0">
            C
          </div>
          <div className="space-y-3">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider font-mono">
              Secure Custom Authentication
            </span>
            <h1 className="text-3xl font-display font-extrabold text-slate-900 tracking-tight leading-tight">
              CEIT Student Portal
            </h1>
            <p className="text-slate-500 text-xs md:text-sm leading-relaxed">
              Log in with your academic credentials to unlock access to student directories, past activities logs, collaborative roadmap boards, and modern profile administration.
            </p>
          </div>

          <div className="hidden lg:flex items-center space-x-3 text-xs text-indigo-600 font-semibold font-mono">
            <Shield className="w-4 h-4 text-indigo-500 animate-pulse" />
            <span>Secure Server-Side Password Verification</span>
          </div>
        </div>

        {/* Auth Glassmorphism Form Card */}
        <div className="lg:col-span-7 bg-white/75 backdrop-blur-md rounded-2xl border border-slate-100/80 shadow-xl p-6 md:p-8 space-y-6">
          
          <div className="flex items-center justify-between pb-2 border-b border-slate-100/50">
            <div>
              <span className="text-[10px] uppercase tracking-widest font-bold text-slate-400 font-mono">
                Student Authorization
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                {isSignUp ? 'Student Self-Registration' : 'Sign In with Credentials'}
              </h2>
            </div>
            <div className="flex items-center space-x-1.5 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100/50">
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
              <span className="text-[10px] text-indigo-700 font-bold font-mono uppercase tracking-wider">
                SQL Portal
              </span>
            </div>
          </div>

          {/* Database Fallback Warning Banner */}
          {dbMode === 'local' && (
            <div className="bg-amber-50/90 border border-amber-200/80 rounded-xl p-4 space-y-2.5 shadow-sm text-slate-700 leading-normal animate-fadeIn">
              <div className="flex items-center space-x-2 text-amber-700 font-bold text-xs md:text-sm">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 animate-pulse text-amber-600" />
                <span>Temporary Local Storage Enabled (Setup Incomplete)</span>
              </div>
              <p className="text-[11px] md:text-xs text-slate-600">
                The portal is operating in temporary file fallback mode because the <strong>'users'</strong> table was not found or could not be queried in your Supabase database.
              </p>
              {supabaseError && (
                <div className="bg-amber-100/40 border border-amber-200/60 p-2 rounded-lg text-[10px] md:text-xs text-amber-800 font-mono break-all">
                  <span className="font-bold">Error Detail:</span> {supabaseError}
                </div>
              )}
              <div className="bg-white/80 border border-amber-100/50 p-2.5 rounded-lg space-y-1.5 text-[10px] md:text-[11px] text-slate-500 font-mono">
                <span className="font-bold text-amber-800 uppercase tracking-wider block">⚠️ Crucial Notice for Cloud Deployments:</span>
                <p>On hosting platforms like Cloud Run/Vercel, the filesystem is ephemeral and resets constantly. Accounts registered here will disappear on server restarts.</p>
                <p className="mt-1 font-semibold text-indigo-700">
                  👉 To fix: Run the SQL migration script from <code className="bg-indigo-50/50 px-1 py-0.5 rounded text-indigo-800 border border-indigo-100">supabase-migration.sql</code> in your Supabase SQL Editor!
                </p>
              </div>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex bg-slate-100/60 p-1 rounded-lg border border-slate-100" role="tablist">
            <button
              onClick={() => {
                if (isLoading) return;
                setIsSignUp(false);
                setErrorMsg('');
                setInfoMsg('');
              }}
              disabled={isLoading}
              className={`flex-1 text-center py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
                !isSignUp
                  ? 'bg-white text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-500 hover:text-slate-900'
              } disabled:opacity-50`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                if (isLoading) return;
                setIsSignUp(true);
                setErrorMsg('');
                setInfoMsg('');
              }}
              disabled={isLoading}
              className={`flex-1 text-center py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
                isSignUp
                  ? 'bg-white text-slate-950 shadow-sm font-extrabold'
                  : 'text-slate-500 hover:text-slate-900'
              } disabled:opacity-50`}
            >
              Create Account
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Username Input */}
              <div className="space-y-1.5">
                <label htmlFor="username" className="text-xs font-bold text-slate-500 block">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserCheck className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="username"
                    type="text"
                    required
                    disabled={isLoading}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                  />
                </div>
              </div>

              {/* Student ID Input */}
              <div className="space-y-1.5">
                <label htmlFor="studentId" className="text-xs font-bold text-slate-500 flex justify-between items-center">
                  <span>Student ID</span>
                  <span className="text-[10px] font-normal text-slate-400 italic">Optional</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Hash className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="studentId"
                    type="text"
                    disabled={isLoading}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Batch Select and Password */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Batch dropdown */}
              <div className="space-y-1.5">
                <label htmlFor="batch" className="text-xs font-bold text-slate-500 block">
                  Academic Batch
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <GraduationCap className="h-4 w-4 text-slate-400" />
                  </div>
                  <select
                    id="batch"
                    required
                    disabled={isLoading}
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    className="block w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all appearance-none cursor-pointer"
                  >
                    {BATCHES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-bold text-slate-500 block">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    disabled={isLoading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-10 py-2 border border-slate-200 rounded-lg text-xs md:text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-60 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Remember Me checkbox (Only for sign in mode) */}
            {!isSignUp && (
              <div className="flex items-center space-x-2 pt-1">
                <input
                  id="rememberMe"
                  type="checkbox"
                  disabled={isLoading}
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500/20 border-slate-300"
                />
                <label htmlFor="rememberMe" className="text-xs text-slate-500 font-medium select-none">
                  Remember Me (Stay signed in)
                </label>
              </div>
            )}

            {/* Messages */}
            {errorMsg && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-lg font-medium leading-normal animate-shake">
                ⚠ {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 p-2.5 rounded-lg font-medium leading-normal animate-fadeIn">
                ✓ {infoMsg}
              </p>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-md hover:shadow-lg transition-all hover:-translate-y-px duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing Authorization...</span>
                </>
              ) : (
                <>
                  <span>{isSignUp ? 'Register Academic Account' : 'Authenticate & Enter'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {/* Guest Entry Option Divider & Button */}
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-100"></div>
              <span className="flex-shrink mx-4 text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">or</span>
              <div className="flex-grow border-t border-slate-100"></div>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleGuestEntry}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-slate-50 hover:bg-slate-100/80 text-slate-600 hover:text-slate-900 text-xs font-bold rounded-lg border border-slate-200 transition-all cursor-pointer focus:outline-none disabled:opacity-75 disabled:cursor-not-allowed"
            >
              <span>Enter as Guest (Read-Only View)</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
