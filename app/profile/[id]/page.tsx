'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import VerifiedBadge from '../../../components/VerifiedBadge';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Edit3, Settings, Share, MapPin, Grid, CheckCircle, Bookmark } from 'lucide-react';

interface Post {
  id: string;
  image_url?: string;
  content: string;
  status?: 'pending' | 'pending_start' | 'in_progress' | 'pending_resolution' | 'resolved';
  created_at: string;
  lat?: number;
  lng?: number;
}

export default function ProfileViewer() {
  const router = useRouter();
  const rawParams = useParams();
  
  // React 19 / Next 15 `useParams()` might be a Promise or standard dict. We'll extract safely.
  const profileId = rawParams?.id as string;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeTab, setActiveTab] = useState<'posts' | 'resolved' | 'saved'>('posts');
  
  const [isMe, setIsMe] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  
  const [stats, setStats] = useState({
     reports: 0,
     resolved: 0,
     supporters: 0,
     supporting: 0
  });

  useEffect(() => {
    if (!profileId) return;

    const fetchIdentity = async () => {
      // Auth context
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUser(user);
        if (user.id === profileId) {
          setIsMe(true);
        } else {
          const { data: followDoc } = await supabase
            .from('follows')
            .select('id')
            .match({ follower_id: user.id, following_id: profileId })
            .single();
          if (followDoc) setIsFollowing(true);
        }
      }

      // Fetch Profile
      const { data: profileData, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .single();
        
      if (profileErr || !profileData) {
        // Handle 404
        setLoading(false);
        return;
      }
      setProfile(profileData);

      // Fetch Associated Posts
      const { data: userPosts } = await supabase
        .from('posts')
        .select('*')
        .eq('user_id', profileId)
        .order('created_at', { ascending: false });

      if (userPosts) {
        setPosts(userPosts);
        
        // Compute Stats
        const reportsMade = userPosts.length;
        const issuesResolved = userPosts.filter(p => p.status === 'resolved').length;
        
        // Real supporters fetch
        const { count: realSupporters } = await supabase
           .from('follows')
           .select('*', { count: 'exact', head: true })
           .eq('following_id', profileId);

        // Real supporting fetch
        const { count: realSupporting } = await supabase
           .from('follows')
           .select('*', { count: 'exact', head: true })
           .eq('follower_id', profileId);

        setStats({
           reports: reportsMade,
           resolved: issuesResolved,
           supporters: realSupporters || 0,
           supporting: realSupporting || 0
        });
      }

      setLoading(false);
    };

    fetchIdentity();
  }, [profileId]);

  const handleSupportToggle = async () => {
    if (!currentUser) return router.push('/login');
    if (isFollowLoading) return;
    setIsFollowLoading(true);

    if (isFollowing) {
      await supabase.from('follows').delete().match({ follower_id: currentUser.id, following_id: profileId });
      setIsFollowing(false);
      setStats(prev => ({ ...prev, supporters: Math.max(0, prev.supporters - 1) }));
    } else {
      await supabase.from('follows').insert({ follower_id: currentUser.id, following_id: profileId });
      setIsFollowing(true);
      setStats(prev => ({ ...prev, supporters: prev.supporters + 1 }));
    }
    setIsFollowLoading(false);
  };

  if (loading) {
     return (
       <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex justify-center py-32">
         <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
       </div>
     );
  }

  if (!profile) {
     return (
       <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 text-center">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Profile Not Found</h1>
          <p className="text-slate-500 mb-6">The citizen you're looking for doesn't exist or was removed.</p>
          <button onClick={() => router.push('/')} className="bg-blue-600 text-white font-bold px-6 py-2.5 rounded-full hover:bg-blue-700 transition">Return to Feed</button>
       </div>
     );
  }

  // Derived Grid Logic
  const renderedPosts = activeTab === 'posts' 
      ? posts 
      : activeTab === 'resolved' 
         ? posts.filter(p => p.status === 'resolved')
         : []; // Saved is empty

  // Grid Variants for Slide Effect
  const tabVariants = {
     hidden: { opacity: 0, x: 20 },
     visible: { opacity: 1, x: 0, transition: { staggerChildren: 0.05 } },
     exit: { opacity: 0, x: -20, transition: { duration: 0.15 } }
  };

  const itemVariants = {
     hidden: { opacity: 0, y: 10 },
     visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-24 md:pb-8 flex flex-col">
       
      {/* Universal Header */}
      <header className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between z-40">
        <div className="flex items-center gap-2">
           <button onClick={() => router.back()} className="text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-full transition active:scale-95">
             <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
           </button>
           <span className="font-bold text-slate-900 dark:text-white tracking-tight text-lg">{profile.handle ? `@${profile.handle}` : 'Identity'}</span>
        </div>
        
        {isMe && (
          <button onClick={() => router.push('/settings')} className="text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-full transition active:scale-95">
             <Settings className="w-5 h-5" />
          </button>
        )}
      </header>

      <main className="max-w-xl mx-auto w-full pt-6 pb-6 flex flex-col flex-1">
         
         {/* Identity Array */}
         <div className="mx-4 px-4 py-8 flex flex-col items-center bg-white dark:bg-slate-800 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800/80">
            <div className="w-24 h-24 bg-gradient-to-tr from-rose-500 via-purple-500 to-orange-500 rounded-full p-[3px] mb-4 shadow-lg">
               <div className="w-full h-full bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center overflow-hidden border-2 border-white dark:border-slate-800">
                  {profile.avatar_url ? (
                     <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                     <span className="text-3xl font-extrabold text-slate-300 dark:text-slate-600 uppercase tracking-tighter">
                       {profile.username?.substring(0, 2) || 'CV'}
                     </span>
                  )}
               </div>
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white leading-tight flex items-center gap-1.5 drop-shadow-sm">
               {profile.username || 'Civic User'}
               {profile.role === 'authority' && <VerifiedBadge />}
            </h1>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1 mb-4 bg-slate-200/50 dark:bg-slate-800/50 px-2.5 py-0.5 rounded-full">
               {profile.role === 'authority' ? 'City Official' : 'Verified Citizen'}
            </span>
            
            {/* Biography */}
            <p className="text-[14px] text-slate-700 dark:text-slate-300 text-center max-w-sm whitespace-pre-wrap font-medium mb-6 leading-relaxed">
               {profile.bio || "Dedicated to building a stronger, safer local community through civic action!"}
            </p>

            {/* Statistics */}
            <div className="flex items-center justify-center gap-6 md:gap-10 w-full mb-8">
               <div className="flex flex-col items-center">
                  <span className="font-black text-slate-900 dark:text-white text-xl">{stats.reports}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">Reports</span>
               </div>
               <div className="flex flex-col items-center">
                  <span className="font-black text-emerald-600 dark:text-emerald-400 text-xl">{stats.resolved}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">Resolved</span>
               </div>
               <div className="flex flex-col items-center">
                  <span className="font-black text-slate-900 dark:text-white text-xl">{stats.supporters}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">Supporters</span>
               </div>
               <div className="flex flex-col items-center">
                  <span className="font-black text-slate-900 dark:text-white text-xl">{stats.supporting}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">Supporting</span>
               </div>
            </div>

            {/* Native Actions */}
            <div className="flex items-center justify-center gap-3 w-full max-w-sm px-2 mb-8">
               {isMe ? (
                  <motion.button whileTap={{ scale: 0.95 }} onClick={() => router.push('/settings')} className="flex-1 bg-slate-900 dark:bg-slate-100 dark:text-slate-900 text-white font-bold py-2.5 rounded-xl shadow-lg shadow-slate-900/20 active:scale-[0.98] transition-transform">
                     Edit Profile
                  </motion.button>
               ) : (
                  <>
                    <motion.button 
                       onClick={handleSupportToggle}
                       disabled={isFollowLoading}
                       whileTap={{ scale: 0.95 }} 
                       className={`flex-1 font-bold py-2.5 rounded-xl shadow-lg active:scale-[0.98] transition-transform ${isFollowing ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700' : 'bg-blue-600 text-white shadow-blue-600/30'} disabled:opacity-70`}
                    >
                       {isFollowing ? 'Following' : 'Support'}
                    </motion.button>
                    <motion.button whileTap={{ scale: 0.95 }} className="flex-1 bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-bold py-2.5 rounded-xl shadow-sm active:scale-[0.98] transition-transform border border-slate-300 dark:border-slate-700">
                       Message
                    </motion.button>
                  </>
               )}
            </div>
         </div>

         {/* Architecture Tabs and Grid Wrapper */}
         <div className="mx-4 mt-6 bg-white dark:bg-slate-800 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800/80 overflow-hidden flex flex-col flex-1 min-h-[450px]">
            <div className="flex items-center w-full border-b border-slate-100 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md z-30">
            <button 
              onClick={() => setActiveTab('posts')} 
              className={`flex-1 flex justify-center py-3 border-b-2 transition-colors duration-200 ${activeTab === 'posts' ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
            >
               <Grid className="w-5 h-5 focus:outline-none" />
            </button>
            <button 
              onClick={() => setActiveTab('resolved')} 
              className={`flex-1 flex justify-center py-3 border-b-2 transition-colors duration-200 ${activeTab === 'resolved' ? 'border-emerald-500 text-emerald-500' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
            >
               <CheckCircle className="w-5 h-5 focus:outline-none" />
            </button>
            <button 
              onClick={() => setActiveTab('saved')} 
              className={`flex-1 flex justify-center py-3 border-b-2 transition-colors duration-200 ${activeTab === 'saved' ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
            >
               <Bookmark className="w-5 h-5 focus:outline-none" />
            </button>
         </div>

         {/* Sliding Grids */}
         <div className="flex-1 w-full overflow-hidden relative min-h-[400px]">
           <AnimatePresence mode="wait">
              <motion.div
                 key={activeTab}
                 variants={tabVariants}
                 initial="hidden"
                 animate="visible"
                 exit="exit"
                 className="absolute inset-0 p-1"
              >
                 {renderedPosts.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400">
                       <span className="font-bold text-lg mb-1">{activeTab === 'saved' ? "Private Repository" : "No Records Found"}</span>
                       <span className="text-sm">This grid space is currently empty.</span>
                    </div>
                 ) : (
                    <div className="grid grid-cols-3 gap-1 content-start mt-1">
                       {renderedPosts.map((post) => (
                          <motion.div 
                             onClick={() => router.push(`/post/${post.id}`)}
                             variants={itemVariants}
                             key={post.id} 
                             className="aspect-square bg-slate-200 dark:bg-slate-800 relative cursor-pointer group flex overflow-hidden border border-slate-100 dark:border-slate-900 transition hover:opacity-90"
                          >
                             {post.image_url ? (
                                <img src={post.image_url} alt="Snap" className="w-full h-full object-cover" />
                             ) : (
                                <div className="w-full h-full p-2 flex items-center justify-center text-center bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-slate-800 dark:to-slate-900">
                                   <p className="text-[9px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 line-clamp-4 leading-snug break-words">
                                      {post.content}
                                   </p>
                                </div>
                             )}
                             {post.lat && post.lng && (
                                <div className="absolute top-1 right-1 bg-white/90 dark:bg-slate-900/90 p-1 rounded-md shadow-sm">
                                   <MapPin className="w-3 h-3 text-red-500" />
                                </div>
                             )}
                          </motion.div>
                       ))}
                    </div>
                 )}
              </motion.div>
           </AnimatePresence>
         </div>
         </div>

      </main>
    </motion.div>
  );
}
