import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/use-store';
import { loginThunk, registerThunk, clearError, clearRegisterSuccess } from '../../store/auth.slice';
import {
  GRADIENT_AUTH_BG,
  GRADIENT_DIALOG,
  GRADIENT_NEON,
  GRADIENT_CTA,
  PINK,
  PURPLE,
  CYAN,
  RED,
  BORDER_PURPLE,
  SHADOW_PURPLE_GLOW,
} from '../../constants/colors';

export const AuthForm: React.FC = () => {
  const dispatch = useAppDispatch();
  const { loading, error, registerSuccess } = useAppSelector((s) => s.auth);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');

  useEffect(() => {
    if (registerSuccess) {
      setMode('login');
      setPassword('');
      dispatch(clearRegisterSuccess());
    }
  }, [registerSuccess, dispatch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(clearError());

    if (mode === 'login') {
      dispatch(loginThunk({ email, password, twoFactorCode: twoFactorCode || undefined }));
    } else {
      dispatch(registerThunk({ email, password, displayName }));
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: GRADIENT_AUTH_BG }}
    >
      <div
        className="absolute w-96 h-96 rounded-full opacity-20 blur-3xl animate-float"
        style={{ background: `radial-gradient(circle, ${PINK}, transparent)`, top: '10%', left: '10%' }}
      />
      <div
        className="absolute w-80 h-80 rounded-full opacity-15 blur-3xl animate-float"
        style={{
          background: `radial-gradient(circle, ${PURPLE}, transparent)`,
          bottom: '15%',
          right: '10%',
          animationDelay: '2s',
        }}
      />
      <div
        className="absolute w-64 h-64 rounded-full opacity-10 blur-3xl animate-float"
        style={{
          background: `radial-gradient(circle, ${CYAN}, transparent)`,
          top: '50%',
          left: '50%',
          animationDelay: '1s',
        }}
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex flex-col gap-5 p-8 w-full max-w-sm animate-bounce-in"
        style={{
          background: GRADIENT_DIALOG,
          border: `1px solid ${BORDER_PURPLE}`,
          borderRadius: '24px',
          boxShadow: SHADOW_PURPLE_GLOW,
          backdropFilter: 'blur(20px)',
        }}
      >
        <div className="text-center">
          <h1
            className="text-3xl font-extrabold font-display"
            style={{
              background: GRADIENT_NEON,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 12px rgba(168,85,247,0.6))',
            }}
          >
            AMA-MIDI
          </h1>
          <p className="text-ama-muted text-sm mt-1 font-medium">Collaborative MIDI Editor</p>
        </div>

        <div
          className="h-px w-full"
          style={{
            background: `linear-gradient(90deg, transparent, rgba(168,85,247,0.4), rgba(255,45,149,0.4), transparent)`,
          }}
        />

        {error && (
          <div
            className="px-4 py-3 rounded-xl text-sm font-semibold text-red-300 animate-slide-up"
            style={{ background: `rgba(239,68,68,0.1)`, border: `1px solid ${RED}4D` }}
          >
            {error}
          </div>
        )}

        <input
          className="ama-input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          className="ama-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />

        {mode === 'register' && (
          <input
            className="ama-input animate-slide-up"
            placeholder="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        )}

        {mode === 'login' && (
          <input
            className="ama-input"
            placeholder="Two-factor code (optional)"
            value={twoFactorCode}
            onChange={(e) => setTwoFactorCode(e.target.value)}
          />
        )}

        <button
          type="submit"
          disabled={loading}
          className="ama-btn w-full py-3 text-base font-bold text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: GRADIENT_CTA,
            boxShadow: '0 4px 20px rgba(168,85,247,0.4), 0 0 40px rgba(255,45,149,0.15)',
          }}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Loading...
            </span>
          ) : mode === 'login' ? (
            'Sign in'
          ) : (
            'Create account'
          )}
        </button>

        <button
          type="button"
          className="text-sm font-semibold text-ama-muted hover:text-ama-cyan transition-colors duration-200"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            dispatch(clearError());
          }}
        >
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <span
            style={{
              background: `linear-gradient(90deg, ${CYAN}, ${PURPLE})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {mode === 'login' ? 'Create one' : 'Sign in'}
          </span>
        </button>
      </form>
    </div>
  );
};
