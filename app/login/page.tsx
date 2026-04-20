'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [isAuthorityMode, setIsAuthorityMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setIsLoading(true);

    if (isAuthorityMode && !isLoginMode) {
      setErrorMsg("Authority accounts are provisioned by city administrators. Sign up is disabled.");
      setIsLoading(false);
      return;
    }

    if (isLoginMode || isAuthorityMode) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
      } else {
        if (isAuthorityMode) {
          router.push('/admin');
        } else {
          router.push('/');
        }
      }
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
      } else {
        if (isAuthorityMode) {
          router.push('/admin');
        } else {
          router.push('/profile');
        }
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 font-sans p-4 relative overflow-hidden">
      {/* Background glow decoration */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-br from-blue-50 via-white to-teal-50">
        <div 
          className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-300/20 blur-[100px] mix-blend-multiply" 
        />
      </div>

      <div className="relative z-10 w-full max-w-md bg-white p-8 sm:p-10 rounded-[2rem] shadow-2xl border border-white/20">
        <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
          <svg className="w-10 h-10 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-11a1 1 0 112 0v2h2a1 1 0 110 2h-2v2a1 1 0 11-2 0v-2H7a1 1 0 110-2h2V7z" clipRule="evenodd" />
          </svg>
        </div>
        
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            {isAuthorityMode ? 'City Authority Portal' : (isLoginMode ? 'Welcome Back!' : 'Create an Account')}
          </h2>
          <p className="text-slate-500 font-medium">
            {isAuthorityMode 
              ? 'Secure access for municipal officials.' 
              : (isLoginMode ? 'Log in to your CivicPost account.' : 'Join CivicPost and make a difference.')}
          </p>
          <div className="w-12 h-1 bg-blue-500 mx-auto rounded-full mt-4" />
        </div>

        <form onSubmit={handleAuthAction} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium text-slate-900 placeholder-slate-400"
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium text-slate-900 placeholder-slate-400"
              placeholder="••••••••"
              required
            />
          </div>

          {errorMsg && (
            <div className="text-red-600 text-sm font-semibold text-center bg-red-50 p-3 rounded-xl border border-red-200 mt-2">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 px-6 mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg rounded-2xl shadow-[0_8px_20px_-6px_rgba(37,99,235,0.5)] hover:shadow-[0_12px_25px_-6px_rgba(37,99,235,0.6)] transition-all transform hover:-translate-y-0.5 active:scale-95 disabled:opacity-70 disabled:hover:translate-y-0 disabled:active:scale-100 flex justify-center items-center gap-2"
          >
            {isLoading ? (
              <><svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Please wait...</>
            ) : (
              isAuthorityMode ? 'Authority Login' : (isLoginMode ? 'Log In' : 'Sign Up')
            )}
          </button>
        </form>

        {isAuthorityMode && (
          <div className="mt-5 text-center">
             <p className="text-[13px] text-slate-400 font-medium leading-relaxed">
               Authority accounts are provisioned by city administrators.<br />Contact support for credentials.
             </p>
          </div>
        )}

        <div className="mt-8 text-center border-t border-slate-100 pt-6 flex flex-col gap-4">
          {!isAuthorityMode && (
            <button
              type="button"
              onClick={() => {
                setIsLoginMode(!isLoginMode);
                setErrorMsg('');
              }}
              className="text-slate-600 font-semibold hover:text-blue-600 transition-colors"
            >
              {isLoginMode 
                ? "Don't have an account? Sign Up" 
                : "Already have an account? Log In"}
            </button>
          )}
          
          <button
            type="button"
            onClick={() => {
              setIsAuthorityMode(!isAuthorityMode);
              setErrorMsg('');
            }}
            className="text-slate-400 font-medium text-sm hover:text-amber-600 hover:underline transition-colors"
          >
            {isAuthorityMode ? "Back to Citizen Login" : "Authority Login"}
          </button>
        </div>
      </div>
    </div>
  );
}
