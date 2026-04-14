'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

interface Issue {
  id: any;
  location: string;
  description: string;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string;
  };
  likes: { count: number }[];
  comments: { count: number }[];
  
  // Backwards compatibility if join fails
  upvotes?: number; 
}

export default function CivicSocialFeed() {
  const router = useRouter();
  
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkAuthAndFetchData = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        router.push('/');
        return;
      }
      setUserId(user.id);
      await fetchIssues();
    };

    checkAuthAndFetchData();
  }, [router]);

  const fetchIssues = async () => {
    setLoading(true);
    // Modified explicit query per instructions
    const { data, error } = await supabase
      .from('issues')
      .select('*, profiles(username, avatar_url), likes(count), comments(count)')
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching issues:', error.message);
    } else {
      setIssues(data as any as Issue[] || []);
    }
    setLoading(false);
  };

  const handleLike = async (id: any) => {
     alert("Like feature implementation coming soon!");
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 md:pb-8">
      {/* Feed Layout */}
      <main className="max-w-xl mx-auto w-full pt-6 px-0 sm:px-4 flex flex-col gap-6">
        
        {/* Mobile Header */}
        <div className="md:hidden px-4 mb-2 flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Civic<span className="text-blue-600">Post</span></h1>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        ) : issues.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-20 h-20 bg-white border border-slate-200 rounded-full flex items-center justify-center mb-6 shadow-sm">
              <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Welcome to CivicPost</h3>
            <p className="text-slate-500 font-medium max-w-sm leading-relaxed">Your feed is currently empty. Be the first to report an issue in your community using the create button.</p>
          </div>
        ) : (
          issues.map((issue) => {
            // Safely parse joined aggregations
            const likesCount = issue.likes?.[0]?.count || issue.upvotes || 0;
            const commentsCount = issue.comments?.[0]?.count || 0;
            const username = issue.profiles?.username || 'civic_citizen';
            const avatarUrl = issue.profiles?.avatar_url || null;

            return (
              <article key={issue.id} className="bg-white border-y sm:border sm:rounded-[24px] border-slate-200 shadow-sm overflow-hidden flex flex-col">
                
                {/* Header: User Info */}
                <div className="flex items-center justify-between p-4 px-5">
                  <div className="flex items-center gap-3 cursor-pointer">
                    <div className="w-11 h-11 bg-gradient-to-tr from-blue-500 to-teal-400 rounded-full p-[2.5px]">
                      <div className="w-full h-full bg-white rounded-full flex items-center justify-center overflow-hidden">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={username} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-bold text-slate-800 text-sm uppercase">{username.substring(0,2)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-900 text-sm tracking-tight">{username}</span>
                      <span className="text-xs text-slate-500 font-medium">{issue.location}</span>
                    </div>
                  </div>
                  <button className="text-slate-400 hover:text-slate-600 p-2"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" /></svg></button>
                </div>

                {/* Body: Content */}
                <div className="px-5 pb-3 pt-1">
                  <p className="text-slate-900 text-[15px] leading-relaxed whitespace-pre-wrap font-medium">
                    {issue.description}
                  </p>
                </div>

                {/* Action Bar (Likes, Comments, Share) */}
                <div className="px-5 py-3 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    {/* Like Button */}
                    <button onClick={() => handleLike(issue.id)} className="flex items-center gap-2 group">
                      <svg className="w-7 h-7 text-slate-800 group-hover:text-red-500 transition-colors active:scale-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                      {likesCount > 0 && <span className="font-bold text-sm text-slate-800">{likesCount}</span>}
                    </button>
                    {/* Comment Button */}
                    <button className="flex items-center gap-2 group">
                      <svg className="w-7 h-7 text-slate-800 group-hover:text-blue-500 transition-colors active:scale-95 transform -scale-x-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                      {commentsCount > 0 && <span className="font-bold text-sm text-slate-800">{commentsCount}</span>}
                    </button>
                    {/* Share Button */}
                    <button className="flex items-center gap-2 group">
                      <svg className="w-7 h-7 text-slate-800 group-hover:text-amber-500 transition-colors active:scale-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                    </button>
                  </div>
                  
                  {/* Save Button (Optional IG standard) */}
                  <button className="group">
                     <svg className="w-7 h-7 text-slate-800 group-hover:text-slate-500 transition-colors active:scale-95" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinelinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                  </button>
                </div>

                {/* Footer Time */}
                <div className="px-5 pb-4">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                    {issue.created_at ? new Date(issue.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) : 'TODAY'}
                  </span>
                </div>
                
              </article>
            );
          })
        )}
      </main>
    </div>
  );
}
