'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import VerifiedBadge from '../../components/VerifiedBadge';
import { Heart, MessageCircle, Search, ArrowLeft, ChevronRight, User, TrendingUp, MapPin, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Profile {
  id: string;
  username: string;
  avatar_url: string;
  role: string;
}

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
    case 'resolved': return <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase whitespace-nowrap">Resolved</span>;
    case 'in_progress': return <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase whitespace-nowrap">In Progress</span>;
    case 'pending_start': return <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase whitespace-nowrap">Verify Start</span>;
    case 'pending_resolution': return <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase whitespace-nowrap">Verify Close</span>;
    default: return <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase whitespace-nowrap">Pending</span>;
  }
};

export default function UniversalSearchRoute() {
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchInitialData = async () => {
      // 1. Fetch Posts
      const { data: fetchedPosts, error: postsError } = await supabase
        .from('posts')
        .select('*, profiles!posts_user_id_fkey(username, avatar_url, role)')
        .or('reports_count.lt.5,reports_count.is.null')
        .order('created_at', { ascending: false });

      // 2. Fetch Profiles array for People Search
      const { data: fetchedProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      if (isMounted && fetchedProfiles) {
         setProfiles(fetchedProfiles);
      }

      if (postsError) {
        console.error('Error fetching posts:', postsError.message);
      } else if (isMounted && fetchedPosts) {
        // Fetch likes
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

      if (isMounted) setLoading(false);
    };

    fetchInitialData();
  }, []);

  // Filter Arrays
  const q = searchQuery.toLowerCase();
  
  const filteredPeople = profiles.filter(p => p.username?.toLowerCase().includes(q));
  const filteredIssues = posts.filter(p => p.content.toLowerCase().includes(q) && !(p.lat && p.lng));
  const filteredLocations = posts.filter(p => p.content.toLowerCase().includes(q) && (p.lat && p.lng));

  // Discovery / Idle Arrays
  const trendingIssues = [...posts].sort((a,b) => (b.likes?.length || 0) - (a.likes?.length || 0)).slice(0, 4);
  const recommendedPeople = profiles.filter(p => p.role === 'authority').slice(0, 3);

  const hasNoResults = q && filteredPeople.length === 0 && filteredIssues.length === 0 && filteredLocations.length === 0;

  // Reusable Component Maps
  const renderPersonRow = (person: Profile) => (
    <motion.div variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }} key={person.id} onClick={() => router.push(`/profile/${person.id}`)} className="bg-white p-3 border border-slate-100 rounded-[20px] flex items-center justify-between cursor-pointer shadow-sm hover:border-blue-300 hover:shadow-md transition-all">
       <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-slate-200 rounded-full overflow-hidden flex items-center justify-center border border-slate-200 shrink-0">
             {person.avatar_url ? (
                <img src={person.avatar_url} alt={person.username} className="w-full h-full object-cover" />
             ) : (
                <User className="w-5 h-5 text-slate-400" />
             )}
          </div>
          <div className="flex flex-col">
             <span className="font-bold text-slate-900 text-[15px] flex items-center gap-1">
               {person.username} 
               {person.role === 'authority' && <VerifiedBadge />}
             </span>
             <span className="text-[12px] text-slate-500 font-medium capitalize">{person.role || 'Citizen'}</span>
          </div>
       </div>
       <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
          <ChevronRight className="w-4 h-4 text-slate-400" />
       </div>
    </motion.div>
  );

  const renderIssueRow = (post: Post, isLocation: boolean = false) => (
       <motion.div variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }} key={post.id} onClick={() => router.push(`/post/${post.id}`)} className="bg-white p-4 pb-3.5 border border-slate-100 rounded-[20px] flex flex-col gap-2.5 cursor-pointer shadow-sm hover:border-blue-300 hover:shadow-md transition-all">
         <div className="flex justify-between items-start gap-3">
            <span className="font-bold text-slate-800 text-[14.5px] line-clamp-2 leading-snug flex-1">
              {post.content}
            </span>
            <div className="shrink-0 pt-0.5">
               {getStatusBadge(post.status)}
            </div>
         </div>
         <div className="flex items-center gap-4 text-[12px] text-slate-500 font-bold mt-0.5">
            <span className="flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-slate-400"/> {post.likes?.length || 0}</span>
            <span className="flex items-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-slate-400"/> Reply</span>
            <span className="ml-auto text-slate-400 font-medium flex items-center gap-1 truncate max-w-[120px]">
               {isLocation && <MapPin className="w-3 h-3 text-red-400" />}
               {post.profiles?.username || 'Unknown'}
            </span>
         </div>
      </motion.div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="min-h-screen bg-slate-50 font-sans pb-24 md:pb-8">
      <main className="max-w-xl mx-auto w-full pt-6 px-0 sm:px-4 flex flex-col gap-5">

        {/* Header */}
        <div className="px-4 mb-2 flex items-center justify-between">
          <button onClick={() => router.push('/')} className="flex items-center justify-center w-10 h-10 bg-white rounded-full border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 active:scale-95 transition-all shadow-sm">
            <ArrowLeft className="w-5 h-5" strokeWidth={2.5}/>
          </button>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 absolute left-1/2 -translate-x-1/2">
            Explore
          </h1>
          <div className="w-10"></div>
        </div>

        {/* Universal Search Input */}
        <div className="px-4">
           <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Search people, issues, or locations..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-900 rounded-[20px] py-3.5 pl-12 pr-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold transition-all"
              />
           </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-4">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="px-4 flex flex-col gap-8 pb-10">
             
             {/* EMPTY STATE: DISCOVERY */}
             {!q && (
                <div className="flex flex-col gap-8 animate-in fade-in duration-300">
                   
                   {/* Recommended People */}
                   {recommendedPeople.length > 0 && (
                      <section className="flex flex-col gap-3">
                         <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-widest pl-1">Suggested Authorities</h3>
                         <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="flex flex-col gap-2">
                            {recommendedPeople.map(renderPersonRow)}
                         </motion.div>
                      </section>
                   )}

                   {/* Trending Issues */}
                   {trendingIssues.length > 0 && (
                      <section className="flex flex-col gap-3">
                         <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 pl-1">
                           <TrendingUp className="w-4 h-4 text-amber-500" />
                           Trending Issues
                         </h3>
                         <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="flex flex-col gap-2">
                            {trendingIssues.map(post => renderIssueRow(post, !!post.lat))}
                         </motion.div>
                      </section>
                   )}
                </div>
             )}

             {/* ACTIVE STATE: QUERY */}
             {q && !hasNoResults && (
                <div className="flex flex-col gap-8 animate-in fade-in duration-300">
                   
                   {/* Results: People */}
                   {filteredPeople.length > 0 && (
                      <section className="flex flex-col gap-3">
                         <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-widest pl-1">People</h3>
                         <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="flex flex-col gap-2">
                            {filteredPeople.map(renderPersonRow)}
                         </motion.div>
                      </section>
                   )}

                   {/* Results: Locations */}
                   {filteredLocations.length > 0 && (
                      <section className="flex flex-col gap-3">
                         <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                           <MapPin className="w-3.5 h-3.5" /> Locations
                         </h3>
                         <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="flex flex-col gap-2">
                            {filteredLocations.map(post => renderIssueRow(post, true))}
                         </motion.div>
                      </section>
                   )}

                   {/* Results: Issues */}
                   {filteredIssues.length > 0 && (
                      <section className="flex flex-col gap-3">
                         <h3 className="text-[13px] font-extrabold text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                           <AlertCircle className="w-3.5 h-3.5" /> Issues
                         </h3>
                         <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }} className="flex flex-col gap-2">
                            {filteredIssues.map(post => renderIssueRow(post, false))}
                         </motion.div>
                      </section>
                   )}
                </div>
             )}

             {/* NOT FOUND STATE */}
             {hasNoResults && (
                <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in-95 duration-300">
                  <div className="w-20 h-20 bg-slate-100 border border-slate-200 rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <Search className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2 tracking-tight">No Results Found</h3>
                  <p className="text-slate-500 font-medium max-w-xs leading-relaxed text-[15px]">We couldn't find any people or issues matching your search.</p>
                  <button onClick={() => setSearchQuery('')} className="mt-8 bg-blue-50 text-blue-600 font-bold px-6 py-2.5 rounded-full hover:bg-blue-100 transition-colors shadow-sm text-sm">
                    Clear Search
                  </button>
                </div>
             )}

          </div>
        )}
      </main>
    </motion.div>
  );
}
