'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        router.push('/');
        return;
      }

      // Fetch Profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      setProfile(profileData || { username: 'citizen_' + user.id.substring(0,6), avatar_url: '' });

      // Fetch User's Issues
      const { data: issuesData } = await supabase
        .from('issues')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      setIssues(issuesData || []);
      setLoading(false);
    };

    fetchUserData();
  }, [router]);

  return (
    <div className="min-h-screen bg-white font-sans pb-24 md:pb-8">
      {/* Mobile Top Header (Classic IG style) */}
      <header className="md:hidden sticky top-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between z-40">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          <span className="font-extrabold text-slate-900 tracking-tight text-lg">{profile?.username || 'Profile'}</span>
        </div>
        <button className="text-slate-800">
           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </header>

      {/* Container */}
      <main className="max-w-4xl mx-auto w-full pt-4 sm:pt-8 md:px-4">
        
        {loading ? (
           <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div></div>
        ) : (
          <>
            {/* Header: Avatar, Username, Edit/Settings */}
            <div className="flex items-center gap-6 px-4 md:px-8 mb-8 mt-4 sm:mt-0">
              {/* Avatar */}
              <div className="w-24 h-24 sm:w-36 sm:h-36 bg-gradient-to-tr from-blue-500 to-indigo-400 rounded-full p-[3px] shrink-0">
                <div className="w-full h-full bg-slate-100 rounded-full flex items-center justify-center overflow-hidden border-[3px] sm:border-4 border-white">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-3xl sm:text-5xl font-bold text-slate-300 uppercase">
                      {profile?.username?.substring(0,2) || 'CT'}
                    </span>
                  )}
                </div>
              </div>

              {/* Info Column */}
              <div className="flex flex-col flex-1 gap-4">
                <div className="flex flex-col xl:flex-row xl:items-center gap-3 xl:gap-6">
                  <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 truncate tracking-tight">{profile?.username}</h1>
                  <div className="flex flex-wrap gap-2">
                    <button className="bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-sm px-4 py-1.5 rounded-lg transition-colors">
                      Edit profile
                    </button>
                    <button className="bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-sm px-4 py-1.5 rounded-lg transition-colors hidden sm:block">
                      Settings
                    </button>
                  </div>
                </div>
                
                {/* Stats */}
                <div className="flex items-center gap-6 text-[15px]">
                  <div className="flex flex-col xl:flex-row xl:gap-1.5 tracking-tight">
                    <span className="font-extrabold text-slate-900">{issues.length}</span>
                    <span className="text-slate-600">posts</span>
                  </div>
                  <div className="flex flex-col xl:flex-row xl:gap-1.5 tracking-tight">
                    <span className="font-extrabold text-slate-900">0</span>
                    <span className="text-slate-600">following</span>
                  </div>
                  <div className="flex flex-col xl:flex-row xl:gap-1.5 tracking-tight">
                    <span className="font-extrabold text-slate-900">12</span>
                    <span className="text-slate-600">civic points</span>
                  </div>
                </div>
                
                <div className="hidden sm:block">
                  <p className="font-semibold text-slate-900 text-[15px]">Community Leader</p>
                  <p className="text-slate-600 text-[15px]">Making our neighborhood better, one report at a time 📍 Focused on fixing local transit.</p>
                </div>
              </div>
            </div>
            
            {/* Bio for smaller screens */}
            <div className="sm:hidden px-4 mb-8">
              <p className="font-semibold text-slate-900 text-[14px]">Community Leader</p>
              <p className="text-slate-600 text-[14px]">Making our neighborhood better, one report at a time 📍 Focused on fixing local transit.</p>
            </div>

            {/* Grid Tabs */}
            <div className="flex border-t border-slate-200 uppercase text-xs font-semibold tracking-widest text-slate-500">
              <button className="flex-1 flex justify-center py-4 border-t border-slate-900 text-slate-900 -mt-[1px] gap-2 items-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                <span className="hidden sm:inline">POSTS</span>
              </button>
              <button className="flex-1 flex justify-center py-4 gap-2 items-center hover:text-slate-900 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                <span className="hidden sm:inline">SAVED</span>
              </button>
            </div>

            {/* Grid Layout */}
            <div className="grid grid-cols-3 gap-[2px] sm:gap-4 md:px-0">
              {issues.length > 0 ? issues.map(issue => (
                <div key={issue.id} className="aspect-square bg-slate-100 relative group cursor-pointer overflow-hidden border border-slate-200/50">
                  {/* Cosmetic Placeholder since we haven't built image uploads yet */}
                  <div className="absolute inset-0 bg-blue-50 flex items-center justify-center p-4">
                     <svg className="w-1/4 h-1/4 text-blue-200 opacity-60" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
                  </div>
                  
                  {/* Overlay on hover (Likes indicator) */}
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white font-extrabold text-lg">
                    <div className="flex items-center gap-2">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                      {issue.upvotes || 0}
                    </div>
                  </div>
                </div>
              )) : (
                // Dummy squares to fill grid if the user has no posts
                [1,2,3,4,5,6].map((i, idx) => (
                  <div key={i} className={`aspect-square bg-slate-50 border border-slate-100 flex items-center justify-center ${idx > 2 ? 'hidden sm:flex' : 'flex'}`}>
                    <svg className="w-8 h-8 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  </div>
                ))
              )}
            </div>
            
          </>
        )}
      </main>
    </div>
  );
}
