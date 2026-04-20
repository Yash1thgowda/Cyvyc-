'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import VerifiedBadge from '../components/VerifiedBadge';

interface Post {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  lat?: number;
  lng?: number;
  image_url?: string;
  profiles: {
    username: string;
    avatar_url: string;
    role?: string;
  };
  likes?: { user_id: string }[];
}

export default function CivicSocialFeed() {
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchInitialData = async () => {
      // 1. MUST fetch ALL posts immediately
      const { data: fetchedPosts, error: postsError } = await supabase
        .from('posts')
        .select('*, profiles!posts_user_id_fkey(username, avatar_url, role)')
        .order('created_at', { ascending: false });

      if (postsError) {
        console.error('Error fetching posts:', postsError.message);
      } else if (isMounted && fetchedPosts) {
        // Fetch likes robustly via second pass to avoid schema cache panic
        const postIds = fetchedPosts.map(p => p.id);
        const { data: likesData } = postIds.length > 0 
           ? await supabase.from('likes').select('*').in('post_id', postIds)
           : { data: [] };

        const stitchedPosts = fetchedPosts.map(post => ({
          ...post,
          likes: likesData ? likesData.filter(l => l.post_id === post.id).map(l => ({ user_id: l.user_id })) : []
        }));
        
        setPosts(stitchedPosts as any as Post[]);
      }

      // Stop loading spinner once we have the initial payload
      if (isMounted) setLoading(false);

      // 2. Resolve identity and strict Role Checking
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (isMounted && !authError && user) {
        setUserId(user.id);
        
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
          
        if (profile && isMounted) {
          setUserRole(profile.role);
        }
      }
    };

    fetchInitialData();

    // 3. Keep Realtime Sub active but non-blocking
    const channel = supabase
      .channel('public:posts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        async (payload) => {
          const { data: newPost } = await supabase
            .from('posts')
            .select('*, profiles(username, avatar_url, role)')
            .eq('id', payload.new.id)
            .single();
            
          if (newPost && isMounted) {
            setPosts((prev) => [{ ...newPost, likes: [] } as any as Post, ...prev]);
          }
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const handleLikeToggle = async (postId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Login to upvote!');
      return;
    }

    const targetPost = posts.find((p) => p.id === postId);
    if (!targetPost) return;

    const hasLiked = targetPost.likes?.some((l) => l.user_id === user.id) || false;

    // Optimistic UI update
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId) {
          let newLikes = post.likes ? [...post.likes] : [];
          if (hasLiked) {
            newLikes = newLikes.filter((l) => l.user_id !== user.id);
          } else {
            newLikes.push({ user_id: user.id });
          }
          return { ...post, likes: newLikes };
        }
        return post;
      })
    );

    // Database resolution
    if (hasLiked) {
      const { error } = await supabase.from('likes').delete().match({ post_id: postId, user_id: user.id });
      if (error) console.error('Like Error Details:', error);
    } else {
      const { error } = await supabase.from('likes').insert({ post_id: postId, user_id: user.id });
      if (error) console.error('Like Error Details:', error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 md:pb-8">
      {userRole === 'authority' && (
        <div className="w-full bg-slate-900 text-slate-100 py-2 text-center text-xs font-bold tracking-wide shadow-md z-50 relative">
          🛡️ Browsing Public Feed as Verified Authority
        </div>
      )}
      <main className="max-w-xl mx-auto w-full pt-6 px-0 sm:px-4 flex flex-col gap-6">

        {/* Mobile Header */}
        <div className="px-4 mb-2 flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Civic<span className="text-blue-600">Post</span>
            {userRole === 'authority' && <span className="text-slate-400 font-medium ml-1.5 text-[22px]">| Official</span>}
          </h1>

          {/* Dynamic Login/Logout Button for the Header */}
          {!userId ? (
            <button
              onClick={() => router.push('/login')}
              className="text-sm font-semibold text-blue-600 bg-blue-50 px-4 py-2 rounded-full hover:bg-blue-100 transition"
            >
              Log in
            </button>
          ) : (
            <div className="flex items-center gap-3">
              {/* VIP Door */}
              {userRole === 'authority' && (
                <button
                  onClick={() => router.push('/admin')}
                  className="text-xs sm:text-sm font-bold text-slate-300 bg-slate-900 border border-slate-700 px-4 py-2 rounded-full hover:bg-slate-800 transition shadow-lg flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  Command Center
                </button>
              )}
              
              <button
                onClick={() => router.push('/create')}
                className="text-sm font-semibold text-white bg-blue-600 px-4 py-2 rounded-full hover:bg-blue-700 transition"
              >
                + Post
              </button>
            </div>
          )}
        </div>

        {/* Main Feed Container */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-20 h-20 bg-white border border-slate-200 rounded-full flex items-center justify-center mb-6 shadow-sm">
              <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Welcome to CivicPost</h3>
            <p className="text-slate-500 font-medium max-w-sm leading-relaxed">Your feed is currently empty. Be the first to report an issue in your community!</p>
          </div>
        ) : (
          posts.map((post) => {
            const likesCount = post.likes?.length || 0;
            const hasLiked = post.likes?.some(l => l.user_id === userId) || false;
            const commentsCount = 0;
            const username = post.profiles?.username || 'civic_citizen';
            const avatarUrl = post.profiles?.avatar_url || null;

            return (
              <article key={post.id} className="bg-white border-y sm:border sm:rounded-[24px] border-slate-200 shadow-sm overflow-hidden flex flex-col">

                {/* Header: User Info */}
                <div className="flex items-center justify-between p-4 px-5">
                  <div className="flex items-center gap-3 cursor-pointer">
                    <div className="w-11 h-11 bg-gradient-to-tr from-blue-500 to-teal-400 rounded-full p-[2.5px]">
                      <div className="w-full h-full bg-white rounded-full flex items-center justify-center overflow-hidden">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt={username} className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-bold text-slate-800 text-sm uppercase">{username.substring(0, 2)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-900 text-sm tracking-tight flex items-center gap-1">
                        {username}
                        {post.profiles?.role === 'authority' && <VerifiedBadge />}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        {post.lat && post.lng ? (
                          <span className="flex items-center gap-1">
                            <svg className="w-3 h-3 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                            Location attached
                          </span>
                        ) : (
                          'Local Community'
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Body: Content */}
                <div className="px-5 pb-3 pt-1">
                  <p className="text-slate-900 text-[15px] leading-relaxed whitespace-pre-wrap font-medium">
                    {post.content}
                  </p>
                  
                  {post.image_url && (
                    <div className="mt-3 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                      <img src={post.image_url} alt="Post Attachment" className="w-full h-auto object-cover max-h-[500px]" />
                    </div>
                  )}
                </div>

                {/* Action Bar */}
                <div className="px-5 py-3 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    {/* Like Button */}
                    <button onClick={() => handleLikeToggle(post.id)} className="flex items-center gap-2 group">
                      <svg className={`w-7 h-7 transition-colors active:scale-95 ${hasLiked ? 'text-red-500 fill-red-500' : 'text-slate-800 group-hover:text-red-500'}`} fill={hasLiked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                      {likesCount > 0 && <span className={`font-bold text-sm ${hasLiked ? 'text-red-500' : 'text-slate-800'}`}>{likesCount}</span>}
                    </button>
                    {/* Comment Button */}
                    <button onClick={() => router.push(`/post/${post.id}`)} className="flex items-center gap-2 group">
                      <svg className="w-7 h-7 text-slate-800 group-hover:text-blue-500 transition-colors active:scale-95 transform -scale-x-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                      {commentsCount > 0 && <span className="font-bold text-sm text-slate-800">{commentsCount}</span>}
                    </button>
                  </div>
                </div>

                {/* Footer Time */}
                <div className="px-5 pb-4">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                    {post.created_at ? new Date(post.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) : 'TODAY'}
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