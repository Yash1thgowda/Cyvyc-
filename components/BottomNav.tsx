'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';

export default function BottomNav() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Check initial auth state
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
    };
    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!isAuthenticated) return null;

  return (
    <>
      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex items-center justify-around py-3 z-50 px-4 pb-safe">
        <button onClick={() => router.push('/')} className={`p-2 transition-transform active:scale-90 ${pathname === '/' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}>
          <svg className="w-7 h-7" fill={pathname === '/' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={pathname === '/' ? 0 : 2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
        </button>
        <button onClick={() => router.push('/search')} className={`p-2 transition-transform active:scale-90 ${pathname === '/search' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}>
          <svg className="w-7 h-7" fill={pathname === '/search' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={pathname === '/search' ? 0 : 2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        </button>
        <button onClick={() => router.push('/create')} className="p-2 text-slate-500 hover:text-slate-900 transition-transform active:scale-90">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
        </button>
        <button onClick={() => router.push('/profile')} className={`p-2 transition-transform active:scale-90 ${pathname === '/profile' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}>
          <svg className="w-7 h-7" fill={pathname === '/profile' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={pathname === '/profile' ? 0 : 2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
        </button>
      </nav>

      {/* Desktop Side Nav */}
      <nav className="hidden md:flex fixed top-0 left-0 h-screen w-20 xl:w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex-col items-center xl:items-start py-8 px-4 z-50 justify-between">
        <div className="w-full flex flex-col items-center xl:items-start">
          <div className="text-xl font-bold text-slate-900 dark:text-white mb-10 xl:px-4 flex items-center gap-2 cursor-pointer hover:opacity-80 pb-6" onClick={() => router.push('/')}>
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shrink-0">
               <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <span className="hidden xl:inline text-2xl font-bold tracking-tight">Cy<span className="text-blue-600">vyc</span></span>
          </div>
          
          <div className="flex flex-col gap-6 w-full">
            <button onClick={() => router.push('/')} className={`group flex items-center gap-4 xl:px-4 py-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full justify-center xl:justify-start ${pathname === '/' ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
              <svg className="w-7 h-7 shrink-0" fill={pathname === '/' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={pathname === '/' ? 0 : 2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
              <span className="hidden xl:inline text-lg">Home</span>
            </button>
            <button onClick={() => router.push('/search')} className={`group flex items-center gap-4 xl:px-4 py-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full justify-center xl:justify-start ${pathname === '/search' ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
              <svg className="w-7 h-7 shrink-0 group-hover:scale-105 transition-transform" fill={pathname === '/search' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={pathname === '/search' ? 0 : 2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              <span className="hidden xl:inline text-lg">Search</span>
            </button>
            <button onClick={() => router.push('/create')} className="group flex items-center gap-4 xl:px-4 py-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full justify-center xl:justify-start font-medium text-slate-700 dark:text-slate-300">
              <svg className="w-7 h-7 shrink-0 group-hover:scale-105 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
              <span className="hidden xl:inline text-lg">Create Post</span>
            </button>
            <button onClick={() => router.push('/profile')} className={`group flex items-center gap-4 xl:px-4 py-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full justify-center xl:justify-start ${pathname === '/profile' ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
              <svg className="w-7 h-7 shrink-0" fill={pathname === '/profile' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={pathname === '/profile' ? 0 : 2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              <span className="hidden xl:inline text-lg">Profile</span>
            </button>
          </div>
        </div>
        
        {/* Sidebar Footer */}
        <div className="flex flex-col items-center xl:items-start w-full opacity-25 xl:px-4 mt-8 pb-4 overflow-hidden">
          <div className="relative w-20 h-20 xl:w-24 xl:h-24 mb-4 flex items-center justify-center text-slate-500">
            <svg className="absolute inset-0 w-full h-full animate-[spin_20s_linear_infinite]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(90 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)" />
              <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(135 12 12)" />
            </svg>
          </div>
          <span className="hidden xl:block text-[11px] font-semibold text-slate-500 tracking-widest uppercase">Cyvyc © 2026</span>
        </div>
      </nav>
    </>
  );
}
