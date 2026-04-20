'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import dynamic from 'next/dynamic';

const DashboardMap = dynamic(() => import('../../components/AdminMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-slate-800 animate-pulse flex flex-col items-center justify-center text-slate-400 font-semibold rounded-2xl border border-slate-700/50 shadow-inner">
      <div className="relative">
        <svg className="w-16 h-16 animate-spin text-blue-500/50" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064" /></svg>
        </div>
      </div>
      <span className="mt-6 tracking-[0.3em] uppercase text-xs text-blue-400/80 font-bold">Establishing Secure Connection...</span>
    </div>
  )
});

interface PostLocation {
  id: string;
  lat: number;
  lng: number;
  content: string;
  image_url?: string;
  created_at: string;
  profiles: {
    username: string;
    avatar_url: string;
  };
}

export default function CommandCenter() {
  const router = useRouter();
  const [posts, setPosts] = useState<PostLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [officialEmail, setOfficialEmail] = useState<string>('Loading...');

  useEffect(() => {
    // Check auth protection
    const checkAuth = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        router.push('/login');
        return;
      }
      setOfficialEmail(user.email || 'Unknown Official');
      fetchMappedPosts();
    };
    checkAuth();
  }, [router]);

  const fetchMappedPosts = async () => {
    setLoading(true);
    // Fetch only posts with lat/lng
    const { data, error } = await supabase
      .from('posts')
      .select('id, content, lat, lng, image_url, created_at, profiles(username, avatar_url)')
      .not('lat', 'is', null)
      .not('lng', 'is', null);

    if (!error && data) {
      setPosts(data as any as PostLocation[]);
    }
    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <div className="h-screen w-full flex bg-slate-900 font-sans overflow-hidden text-slate-100">
      
      {/* Sidebar Command Navbar */}
      <aside className="w-72 bg-slate-950 border-r border-slate-800 flex flex-col justify-between shrink-0 shadow-xl overflow-y-auto">
        
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="h-20 flex items-center gap-4 px-6 border-b border-slate-800 bg-slate-900/50">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shrink-0 shadow-sm border border-blue-500">
               <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-[0.25em] text-blue-400 uppercase leading-tight">System Access</span>
              <h1 className="text-sm font-extrabold text-slate-100 tracking-tight leading-tight">CivicPost<br/>Command Center</h1>
            </div>
          </div>

          {/* User Status Module */}
          <div className="px-6 py-6 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Active Session</h3>
            
            <div className="bg-slate-900 rounded-xl p-4 border border-slate-700/50 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
              <p className="text-sm font-semibold text-slate-100 truncate" title={officialEmail}>{officialEmail}</p>
              <p className="text-xs font-medium text-slate-400 mt-1">ID: SUP-AUTH-000</p>
            </div>
          </div>
        </div>

        {/* Action Bottom */}
        <div className="p-6 mt-auto">
          <button 
            onClick={handleSignOut}
            className="w-full py-3 bg-slate-900 border border-slate-700 text-slate-300 font-bold rounded-xl hover:bg-slate-800 hover:text-white hover:border-slate-600 transition-all flex items-center justify-center gap-2 group active:scale-95"
          >
            <svg className="w-5 h-5 text-slate-400 group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Map Viewer */}
      <main className="flex-1 flex flex-col relative w-full h-full bg-slate-900 p-0 m-0">
        
        {/* Floating Controls Overlay */}
        <div className="absolute top-6 left-6 z-[1000] pointer-events-none">
          <button 
            onClick={() => router.push('/')}
            className="bg-slate-950/90 backdrop-blur-md border border-slate-800 hover:border-slate-600 text-slate-200 font-semibold px-4 py-2 rounded-lg pointer-events-auto transition-all shadow-xl flex items-center gap-2 hover:bg-slate-800 active:scale-95 text-sm"
          >
            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Exit to Citizen Feed
          </button>
        </div>

        {/* The God-View react-leaflet Map wrapper */}
        <div className="w-full h-full bg-slate-800 relative z-0">
          <DashboardMap posts={posts} />
        </div>
        
      </main>
    </div>
  );
}
