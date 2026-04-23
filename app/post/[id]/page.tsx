'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabase';
import VerifiedBadge from '../../../components/VerifiedBadge';
import { Heart } from 'lucide-react';

interface PostData {
  id: string;
  status?: 'pending' | 'pending_start' | 'in_progress' | 'pending_resolution' | 'resolved';
  content: string;
  user_id: string;
  image_url?: string;
  created_at: string;
  lat?: number;
  lng?: number;
  profiles: {
    username: string;
    avatar_url: string;
    role: string;
  };
  likes?: { user_id: string }[];
}

interface CommentData {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: {
    username: string;
    avatar_url: string;
    role: string;
  };
}

const getStatusBadge = (status?: string) => {
  switch(status) {
    case 'resolved': return <span className="bg-green-100 text-green-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap ml-auto">Resolved</span>;
    case 'in_progress': return <span className="bg-blue-100 text-blue-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap ml-auto">In Progress</span>;
    case 'pending_start': return <span className="bg-indigo-100 text-indigo-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap ml-auto">Verify Start</span>;
    case 'pending_resolution': return <span className="bg-purple-100 text-purple-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap ml-auto">Verify Close</span>;
    default: return <span className="bg-amber-100 text-amber-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase whitespace-nowrap ml-auto">Pending</span>;
  }
};

export default function PostDetailView() {
  const { id } = useParams();
  const router = useRouter();
  
  const [post, setPost] = useState<PostData | null>(null);
  const [comments, setComments] = useState<CommentData[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchAllData = async () => {
      // 1. Fetch Current Logged in User metadata (for form)
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('username, avatar_url, role')
          .eq('id', user.id)
          .single();
        if (userProfile) {
           setCurrentUser({ id: user.id, ...userProfile });
        } else {
           setCurrentUser({ id: user.id }); // Fallback
        }
      }

      // 2. Fetch the Target Post
      const { data: postData } = await supabase
        .from('posts')
        .select('*, profiles!posts_user_id_fkey(username, avatar_url, role)')
        .eq('id', id)
        .single();
        
      if (postData) {
        const { data: likesData } = await supabase
          .from('likes')
          .select('user_id')
          .eq('post_id', id);
          
        setPost({ ...postData, likes: likesData || [] } as any as PostData);
      }

      // 3. Fetch all related Comments natively
      const { data: commentsData } = await supabase
        .from('comments')
        .select('*, profiles!comments_user_id_fkey(username, avatar_url, role)')
        .eq('post_id', id)
        .order('created_at', { ascending: true });
        
      if (commentsData) {
        setComments(commentsData as any as CommentData[]);
      }

      setLoading(false);
    };

    if (id) {
      fetchAllData();
    }
  }, [id]);

  const handleLikeToggle = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Login to upvote!');
      return;
    }
    if (!post) return;

    const postId = post.id;
    const hasLiked = post.likes?.some(l => l.user_id === user.id) || false;

    // Optimistic toggle
    setPost(prev => {
      if (!prev) return prev;
      let newLikes = prev.likes ? [...prev.likes] : [];
      if (hasLiked) {
        newLikes = newLikes.filter(l => l.user_id !== user.id);
      } else {
        newLikes.push({ user_id: user.id });
      }
      return { ...prev, likes: newLikes };
    });

    if (hasLiked) {
      const { error } = await supabase.from('likes').delete().match({ post_id: postId, user_id: user.id });
      if (error) console.error('Like Error Details:', error);
    } else {
      const { error } = await supabase.from('likes').insert({ post_id: postId, user_id: user.id });
      if (error) console.error('Like Error Details:', error);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!post) return;
    
    // Ensure the user is either an authority or the author of the post
    if (currentUser?.role !== 'authority' && currentUser?.id !== post.user_id) {
       return;
    }

    // Optimistically update UI
    setPost(prev => prev ? { ...prev, status: newStatus as any } : null);

    const { error } = await supabase
      .from('posts')
      .update({ status: newStatus })
      .eq('id', post.id);

    if (error) {
       console.error('Failed to update status:', error);
       alert('Status update failed.');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('You must be logged in to comment');
      return;
    }
    
    if (!newComment.trim()) return;

    setSubmitting(true);

    const { data: insertedComment, error } = await supabase
      .from('comments')
      .insert([{
        post_id: id,
        user_id: user.id,
        content: newComment.trim(),
      }])
      .select('*, profiles!comments_user_id_fkey(username, avatar_url, role)')
      .single();

    if (!error && insertedComment) {
      // Optimistically snap the new comment to the bottom of the feed!
      setComments(prev => [...prev, insertedComment as any as CommentData]);
      setNewComment('');
    } else {
      console.error('Comment Error:', error?.message || error);
      if (error) alert(error.message);
    }
    
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex justify-center py-20 font-sans">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!post) {
    return (
       <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
          <h2 className="text-xl font-bold text-slate-800">Post not found</h2>
          <button onClick={() => router.back()} className="mt-4 text-blue-600 font-semibold hover:underline">Go Back</button>
       </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans sm:py-8 lg:py-12">
      <div className="max-w-2xl mx-auto w-full bg-white sm:rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Header Ribbon */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-10 w-full shrink-0 shadow-sm">
           <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors font-bold text-sm">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
             Back
           </button>
           <span className="text-slate-900 font-extrabold tracking-tight">Issue Report Viewer</span>
           <div className="w-16"></div>
        </div>
        
        <div className="bg-red-100 text-red-500 p-2 font-bold text-center text-xs">DEBUG -&gt; Role: {currentUser?.role || 'undefined'} | Status: {post.status || 'undefined'}</div>

        {/* Content Body */}
        <div className="p-6">
           <div className="flex items-center gap-4 mb-6">
             <div className="w-14 h-14 bg-gradient-to-tr from-blue-500 to-teal-400 rounded-full p-[2.5px] cursor-pointer">
               <div className="w-full h-full bg-white rounded-full flex items-center justify-center overflow-hidden border border-white">
                 {post.profiles?.avatar_url ? (
                   <img src={post.profiles.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                 ) : (
                   <span className="font-bold text-slate-800 text-lg uppercase">{post.profiles?.username?.substring(0, 2) || 'CV'}</span>
                 )}
               </div>
             </div>
             
             <div className="flex flex-col">
               <div className="flex items-center gap-1.5">
                 <span className="font-bold text-slate-900 text-lg tracking-tight hover:underline cursor-pointer">{post.profiles?.username || 'Civic Citizen'}</span>
                 {post.profiles?.role === 'authority' && <VerifiedBadge />}
               </div>
               
               <div className="flex items-center gap-3 mt-0.5">
                 <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                    {new Date(post.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                 </span>
                 {post.lat && post.lng && (
                   <span className="text-[11px] font-bold text-red-500 bg-red-50 border border-red-100 px-2 rounded-full py-0.5 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                      Geo-Tagged
                   </span>
                 )}
                 {getStatusBadge(post.status)}
               </div>
             </div>
           </div>

           <p className="text-slate-800 text-[17px] leading-relaxed whitespace-pre-wrap font-medium mb-6">
             {post.content}
           </p>

           {post.image_url && (
             <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 mb-6 shadow-sm">
               <img src={post.image_url} alt="Attached Document" className="w-full h-auto object-cover max-h-[700px]" />
             </div>
           )}
        </div>

        {/* Authority Management Panel */}
        {currentUser?.role === 'authority' && (post.status === 'pending' || !post.status || post.status === 'in_progress') && (
           <div className="px-6 pb-4">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl shadow-sm">
                 <h4 className="text-sm font-bold text-slate-800 mb-3 tracking-tight">Authority Management</h4>
                 <div className="flex items-center gap-3">
                    {(post.status === 'pending' || !post.status) && (
                      <button 
                        onClick={() => handleStatusChange('pending_start')}
                        className={`flex-1 py-2 px-3 text-xs md:text-sm font-bold rounded-lg border transition-colors bg-indigo-100 border-indigo-300 text-indigo-800 hover:bg-indigo-200`}
                      >
                        Request to Start Work
                      </button>
                    )}
                    {post.status === 'in_progress' && (
                      <button 
                        onClick={() => handleStatusChange('pending_resolution')}
                        className={`flex-1 py-2 px-3 text-xs md:text-sm font-bold rounded-lg border transition-colors bg-purple-100 border-purple-300 text-purple-800 hover:bg-purple-200`}
                      >
                        Request Resolution
                      </button>
                    )}
                 </div>
              </div>
           </div>
        )}

        {/* Citizen Verification Panel (Phase 1) */}
        {post.status === 'pending_start' && currentUser?.id === post.user_id && (
           <div className="px-6 pb-4">
              <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl shadow-sm">
                 <h4 className="text-sm font-bold text-indigo-900 mb-2 tracking-tight">Approve Work Start</h4>
                 <p className="text-xs text-indigo-700 mb-4">An authority has requested to begin work on your issue. Please approve or reject this request.</p>
                 <div className="flex items-center gap-3">
                    <button 
                      onClick={() => handleStatusChange('in_progress')}
                      className="flex-1 py-2 px-3 text-sm font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                      Approve Work Start
                    </button>
                    <button 
                      onClick={async () => {
                        const reason = prompt("Please provide a reason for rejecting this request:");
                        if (reason) {
                          const { data: insertedComment } = await supabase
                            .from('comments')
                            .insert([{ post_id: id, user_id: currentUser.id, content: `[Rejected Start Request]: ${reason}` }])
                            .select('*, profiles!comments_user_id_fkey(username, avatar_url, role)')
                            .single();
                          if (insertedComment) {
                             setComments(prev => [...prev, insertedComment as any as CommentData]);
                          }
                          handleStatusChange('pending');
                        }
                      }}
                      className="flex-1 py-2 px-3 text-sm font-bold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                    >
                      Reject
                    </button>
                 </div>
              </div>
           </div>
        )}

        {/* Citizen Verification Panel (Phase 2) */}
        {post.status === 'pending_resolution' && currentUser?.id === post.user_id && (
           <div className="px-6 pb-4">
              <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl shadow-sm">
                 <h4 className="text-sm font-bold text-purple-900 mb-2 tracking-tight">Resolution Verification</h4>
                 <p className="text-xs text-purple-700 mb-4">An authority has marked this issue as resolved. Please verify and close the issue, or dispute it if further action is needed.</p>
                 <div className="flex items-center gap-3">
                    <button 
                      onClick={() => handleStatusChange('resolved')}
                      className="flex-1 py-2 px-3 text-sm font-bold rounded-lg bg-green-600 text-white hover:bg-green-700 transition-colors shadow-sm"
                    >
                      Verify & Resolve
                    </button>
                    <button 
                      onClick={async () => {
                        const reason = prompt("Please provide a reason for disputing the resolution:");
                        if (reason) {
                          const { data: insertedComment } = await supabase
                            .from('comments')
                            .insert([{ post_id: id, user_id: currentUser.id, content: `[Dispute Reason]: ${reason}` }])
                            .select('*, profiles!comments_user_id_fkey(username, avatar_url, role)')
                            .single();
                          if (insertedComment) {
                             setComments(prev => [...prev, insertedComment as any as CommentData]);
                          }
                          handleStatusChange('in_progress');
                        }
                      }}
                      className="flex-1 py-2 px-3 text-sm font-bold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                    >
                      Dispute
                    </button>
                 </div>
              </div>
           </div>
        )}
        
        {/* Thank You Message */}
        {post.status === 'resolved' && (
           <div className="px-6 pb-4">
              <div className="bg-green-50 border border-green-200 text-green-800 p-3 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm">
                <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                This community issue has been officially resolved. Thank you!
              </div>
           </div>
        )}

        <div className="px-6 py-4 border-y border-slate-100 flex items-center gap-6">
           <button onClick={handleLikeToggle} className="flex items-center gap-2 group flex-1 justify-center py-2 rounded-xl hover:bg-slate-50 transition-colors">
              <Heart className={`w-6 h-6 transition-colors active:scale-95 ${post.likes?.some(l => l.user_id === currentUser?.id) ? 'text-red-500 fill-red-500' : 'text-slate-500 group-hover:text-red-500'}`} fill={post.likes?.some(l => l.user_id === currentUser?.id) ? "currentColor" : "none"} strokeWidth={2} />
              <span className={`font-bold ${post.likes?.some(l => l.user_id === currentUser?.id) ? 'text-red-500' : 'text-slate-600 group-hover:text-red-500'}`}>
                {post.likes && post.likes.length > 0 ? `${post.likes.length} Upvote${post.likes.length !== 1 ? 's' : ''}` : 'Upvote'}
              </span>
           </button>
        </div>

        {/* Dynamic Comments Section */}
        <div className="bg-slate-50/50 p-6 flex-1 min-h-[300px] flex flex-col">
           <h3 className="text-lg font-bold text-slate-900 mb-6 tracking-tight flex items-center gap-2">
             Citizen Discourse
             <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">{comments.length}</span>
           </h3>
           
           <div className="flex flex-col gap-6 flex-1 mb-8">
              {comments.length === 0 ? (
                <div className="text-center py-8">
                   <p className="text-slate-500 font-medium">No comments yet. Start the conversation!</p>
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-4">
                     {/* Comment Avatar */}
                     <div className="w-10 h-10 bg-slate-200 rounded-full shrink-0 flex items-center justify-center font-bold text-slate-500 overflow-hidden border border-slate-300">
                        {comment.profiles?.avatar_url ? (
                          <img src={comment.profiles.avatar_url} alt="User" className="w-full h-full object-cover" />
                        ) : (
                          <span>{comment.profiles?.username?.substring(0,2).toUpperCase() || 'U'}</span>
                        )}
                     </div>
                     
                     <div className="flex-1 bg-white p-3.5 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm">
                        <div className="flex items-center gap-1.5 mb-1">
                           <span className="font-bold text-sm text-slate-900 tracking-tight">{comment.profiles?.username || 'Unknown'}</span>
                           {comment.profiles?.role === 'authority' && <VerifiedBadge />}
                           <span className="text-[11px] text-slate-400 font-medium ml-2">
                              {new Date(comment.created_at).toLocaleDateString()}
                           </span>
                        </div>
                        <p className="text-slate-700 text-[14px] leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                     </div>
                  </div>
                ))
              )}
           </div>
           
           {/* Submit Form */}
           {currentUser ? (
             <form onSubmit={handlePostComment} className="flex gap-3 items-end mt-auto pt-4 border-t border-slate-200">
                <div className="w-10 h-10 bg-blue-100 rounded-full shrink-0 border border-blue-200 flex items-center justify-center font-bold text-blue-600 overflow-hidden">
                   {currentUser.avatar_url ? (
                     <img src={currentUser.avatar_url} alt="Me" className="w-full h-full object-cover" />
                   ) : (
                     <span>{currentUser.username?.substring(0,2).toUpperCase() || 'ME'}</span>
                   )}
                </div>
                <div className="flex-1 relative">
                  <textarea 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="w-full bg-white text-slate-900 placeholder-slate-400 border border-slate-200 rounded-2xl px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none min-h-[50px] shadow-sm"
                    rows={1}
                  />
                  <button 
                    type="submit" 
                    disabled={submitting || !newComment.trim()}
                    className="absolute right-2 bottom-2 p-1.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                  </button>
                </div>
             </form>
           ) : (
             <div className="mt-auto pt-4 border-t border-slate-200 text-center">
                <button onClick={() => router.push('/login')} className="text-blue-600 font-bold hover:underline">Log in</button>
                <span className="text-slate-500"> to join the discussion.</span>
             </div>
           )}
        </div>

      </div>
    </div>
  );
}
