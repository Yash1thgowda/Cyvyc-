'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { motion } from 'framer-motion';

const FloatingBackground = () => {
  const emojis = ['🏛️', '🏗️', '🛣️', '🌳', '🚦', '🚧', '🏥', '🚌', '🏙️'];
  
  // Prevent hydration mismatch by rendering only after mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden blur-[4px] opacity-30 select-none">
      {[...Array(15)].map((_, i) => {
        const emoji = emojis[i % emojis.length];
        const initialX = Math.random() * 100;
        const initialY = Math.random() * 100;
        return (
          <motion.div
            key={i}
            className="absolute text-5xl md:text-7xl drop-shadow-xl opacity-80"
            initial={{ left: `${initialX}vw`, top: `${initialY}vh`, rotate: 0 }}
            animate={{ 
              top: [`${initialY}vh`, `${initialY - 30}vh`, `${initialY + 20}vh`],
              rotate: [0, 90, 180, 270, 360],
              left: [`${initialX}vw`, `${initialX + 10}vw`, `${initialX - 10}vw`]
            }}
            transition={{
              duration: 40 + Math.random() * 30,
              repeat: Infinity,
              ease: "linear",
              repeatType: "reverse"
            }}
          >
            {emoji}
          </motion.div>
        );
      })}
    </div>
  );
};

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
      
      {/* Background Physics Layer */}
      <FloatingBackground />

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md bg-white/80 backdrop-blur-2xl p-8 sm:p-10 rounded-[2rem] shadow-2xl border border-white"
      >
        <div className="w-20 h-20 bg-blue-50/80 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ring-1 ring-blue-100">
          <svg className="w-10 h-10 text-blue-600 drop-shadow-sm" fill="currentColor" viewBox="0 0 20 20">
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
          <div className="w-12 h-1 bg-blue-500 mx-auto rounded-full mt-4 shadow-sm" />
        </div>

        <form onSubmit={handleAuthAction} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/90 border border-slate-200 px-4 py-3.5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium text-slate-900 placeholder-slate-400 shadow-sm"
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/90 border border-slate-200 px-4 py-3.5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium text-slate-900 placeholder-slate-400 shadow-sm"
              placeholder="••••••••"
              required
            />
          </div>

          {errorMsg && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-red-600 text-sm font-bold text-center bg-red-50 p-3 rounded-2xl border border-red-200 mt-2 shadow-sm">
              {errorMsg}
            </motion.div>
          )}

          <motion.button
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={isLoading}
            className="w-full py-4 px-6 mt-2 bg-gradient-to-tr from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white font-extrabold text-lg rounded-2xl shadow-lg transition-colors flex justify-center items-center gap-2 will-change-transform disabled:opacity-70 disabled:pointer-events-none"
          >
            {isLoading ? (
              <><svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Please wait...</>
            ) : (
              isAuthorityMode ? 'Authority Login' : (isLoginMode ? 'Log In' : 'Sign Up')
            )}
          </motion.button>
        </form>

        {isAuthorityMode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-5 text-center">
             <p className="text-[13px] text-slate-400 font-medium leading-relaxed">
               Authority accounts are provisioned by city administrators.<br />Contact support for credentials.
             </p>
          </motion.div>
        )}

        <div className="mt-8 text-center border-t border-slate-100/50 pt-6 flex flex-col gap-4">
          {!isAuthorityMode && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                setIsLoginMode(!isLoginMode);
                setErrorMsg('');
              }}
              className="text-slate-600 font-bold hover:text-blue-600 transition-colors"
            >
              {isLoginMode 
                ? "Don't have an account? Sign Up" 
                : "Already have an account? Log In"}
            </motion.button>
          )}
          
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => {
              setIsAuthorityMode(!isAuthorityMode);
              setErrorMsg('');
            }}
            className="text-slate-400 font-bold text-sm hover:text-amber-600 transition-colors"
          >
            {isAuthorityMode ? "Back to Citizen Login" : "Authority Login"}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
