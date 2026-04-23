'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import VerifiedBadge from '../components/VerifiedBadge';
import { Heart, MessageCircle, Flag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Post {
  id: string;
  status?: 'pending' | 'pending_start' | 'in_progress' | 'pending_resolution' | 'resolved';
  content: string;
  created_at: string;
  user_id: string;
  lat?: number;
  lng?: number;
  image_url?: string;
  reports_count?: number;
  profiles: {
    username: string;
    avatar_url: string;
    role?: string;
  };
  likes?: { user_id: string }[];
}

const getStatusBadge = (status?: string) => {
  switch(status) {
    case 'resolved': return <span className="bg-green-100 text-green-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap">Resolved</span>;
    case 'in_progress': return <span className="bg-blue-100 text-blue-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap">In Progress</span>;
    case 'pending_start': return <span className="bg-indigo-100 text-indigo-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap">Verify Start</span>;
    case 'pending_resolution': return <span className="bg-purple-100 text-purple-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap">Verify Close</span>;
    default: return <span className="bg-amber-100 text-amber-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap">Pending</span>;
  }
};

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
        .or('reports_count.lt.5,reports_count.is.null')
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
        
        setPosts(stitchedPosts as unknown as Post[]);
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
            setPosts((prev) => [{ ...newPost, likes: [] } as unknown as Post, ...prev]);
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

  const handleReport = async (postId: string) => {
    if (!userId) {
      alert('You must log in to report a post.');
      router.push('/login');
      return;
    }

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    alert('Thank you, this post has been flagged for moderation review.');

    // Fetch current count to modify
    const currentCount = post.reports_count || 0;
    const newCount = currentCount + 1;

    // Optimistically hide if threshold reached
    if (newCount >= 5) {
      setPosts((prev) => prev.filter(p => p.id !== postId));
    }

    const { error } = await supabase
      .from('posts')
      .update({ reports_count: newCount })
      .eq('id', postId);

    if (error) console.error('Failed to submit report:', error);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-24 md:pb-8"
    >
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
          <motion.div 
             initial="hidden"
             animate="show"
             variants={{
                hidden: { opacity: 0 },
                show: { opacity: 1, transition: { staggerChildren: 0.1 } }
             }}
             className="flex flex-col gap-6 w-full"
          >
            {posts.map((post) => {
            const likesCount = post.likes?.length || 0;
            const hasLiked = post.likes?.some(l => l.user_id === userId) || false;
            const commentsCount = 0;
            const username = post.profiles?.username || 'civic_citizen';
            const avatarUrl = post.profiles?.avatar_url || null;

            return (
              <motion.article 
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 25 } }
                }}
                key={post.id} 
                className="bg-white border-y sm:border sm:rounded-[24px] border-slate-200 shadow-sm overflow-hidden flex flex-col"
              >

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
                            <svg className="w-3 h-3 text-red-500 drop-shadow-md" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                            Location attached
                          </span>
                        ) : (
                          'Local Community'
                        )}
                      </span>
                    </div>
                  </div>
                  {getStatusBadge(post.status)}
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

                {post.status === 'resolved' && (
                  <div className="mx-5 mb-3 bg-green-50 border border-green-200 text-green-800 p-3 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm">
                    <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                    This community issue has been officially resolved. Thank you!
                  </div>
                )}

                {/* Action Bar */}
                <div className="px-5 py-3 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    {/* Like Button */}
                    <button onClick={() => handleLikeToggle(post.id)} className="flex items-center gap-2 group">
                      <Heart className={`w-7 h-7 transition-colors active:scale-95 ${hasLiked ? 'text-red-500 fill-red-500' : 'text-slate-800 group-hover:text-red-500'}`} fill={hasLiked ? "currentColor" : "none"} strokeWidth={2} />
                      {likesCount > 0 && <span className={`font-bold text-sm ${hasLiked ? 'text-red-500' : 'text-slate-800'}`}>{likesCount}</span>}
                    </button>
                    {/* Comment Button */}
                    <button onClick={() => router.push(`/post/${post.id}`)} className="flex items-center gap-2 group">
                      <MessageCircle className="w-7 h-7 text-slate-800 group-hover:text-blue-500 transition-colors active:scale-95 transform -scale-x-100" strokeWidth={2} />
                      {commentsCount > 0 && <span className="font-bold text-sm text-slate-800">{commentsCount}</span>}
                    </button>
                    {/* Report Button */}
                    <button onClick={() => handleReport(post.id)} className="flex items-center gap-1.5 group text-slate-300 hover:text-amber-500 transition-colors ml-4 pt-1" title="Report Post">
                      <Flag className="w-5 h-5 active:scale-95" strokeWidth={2.5} />
                    </button>
                  </div>
                </div>

                {/* Footer Time */}
                <div className="px-5 pb-4">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                    {post.created_at ? new Date(post.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) : 'TODAY'}
                  </span>
                </div>

              </motion.article>
            );
          })}
          </motion.div>
        )}
      </main>
    </motion.div>
  );
}