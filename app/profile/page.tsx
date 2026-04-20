'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import VerifiedBadge from '../../components/VerifiedBadge';

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  
  // Form State
  const [editUsername, setEditUsername] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');

  // Settings Toggles (UI only)
  const [pushEnabled, setPushEnabled] = useState(true);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        router.push('/login');
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (profileData) {
        setProfile(profileData);
        setEditUsername(profileData.username || '');
        setEditHandle(profileData.handle || '');
        setEditBio(profileData.bio || '');
        setEditAvatarUrl(profileData.avatar_url || '');
      }
      setLoading(false);

      // Fetch user specific posts
      const { data: postsData } = await supabase
        .from('posts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      setUserPosts(postsData || []);
      setLoadingPosts(false);
    };

    fetchUserData();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setSaveError('');
    
    // Basic validation
    if (!editUsername.trim() || !editHandle.trim()) {
      setSaveError('Username and handle are required.');
      setSaving(false);
      return;
    }

    // Strip '@' if they typed it
    const cleanHandle = editHandle.startsWith('@') ? editHandle.substring(1) : editHandle;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Check if handle is taken by someone else
      const { data: existingHandle } = await supabase
        .from('profiles')
        .select('id')
        .eq('handle', cleanHandle)
        .neq('id', user.id)
        .single();

      if (existingHandle) {
        setSaveError('This handle is already taken. Please choose another.');
        setSaving(false);
        return;
      }

      // Update profile
      const { error } = await supabase
        .from('profiles')
        .update({
          username: editUsername,
          handle: cleanHandle,
          bio: editBio,
          avatar_url: editAvatarUrl,
        })
        .eq('id', user.id);

      if (error) throw error;

      // Update local state
      setProfile({
        ...profile,
        username: editUsername,
        handle: cleanHandle,
        bio: editBio,
        avatar_url: editAvatarUrl,
      });
      setIsEditing(false);
    } catch (error: any) {
      setSaveError(error.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24 md:pb-8">
      {/* Top Navigation */}
      <header className="sticky top-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between z-40">
        <div className="flex items-center gap-2">
          <button onClick={() => router.push('/')} className="text-slate-800 hover:bg-slate-100 p-2 rounded-full transition">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          </button>
          <span className="font-bold text-slate-900 tracking-tight text-lg">{profile?.handle ? `@${profile.handle}` : 'Profile'}</span>
        </div>
      </header>

      <main className="max-w-md mx-auto w-full pt-6 px-4">
        
        {/* Profile Header (Instagram style) */}
        <div className="flex items-center gap-6 mb-6">
          {/* Avatar */}
          <div className="w-24 h-24 bg-gradient-to-tr from-rose-500 via-purple-500 to-orange-500 rounded-full p-[3px] shrink-0">
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center overflow-hidden border-2 border-white">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-bold text-slate-300 uppercase">
                  {profile?.username?.substring(0, 2) || 'CV'}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col flex-1">
            <h1 className="text-xl font-bold text-slate-900 leading-tight flex items-center gap-1.5">
              {profile?.username || 'Civic User'}
              {profile?.role === 'authority' && <VerifiedBadge />}
            </h1>
            {profile?.handle && <p className="text-slate-500 text-sm font-medium">@{profile?.handle}</p>}
            
            <div className="flex items-center gap-6 mt-3">
              <div className="flex flex-col items-center cursor-pointer hover:opacity-80 transition-opacity">
                <span className="font-bold text-slate-900 text-lg leading-none">{profile?.followers_count || 0}</span>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider font-bold mt-1">Followers</span>
              </div>
              <div className="flex flex-col items-center cursor-pointer hover:opacity-80 transition-opacity">
                <span className="font-bold text-slate-900 text-lg leading-none">{profile?.following_count || 0}</span>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider font-bold mt-1">Following</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bio */}
        <div className="mb-6">
          <p className="text-sm text-slate-800 whitespace-pre-wrap">
            {profile?.bio || 'Passionate about making my community better.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mb-8">
          <button 
            onClick={() => setIsEditing(!isEditing)}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-sm py-2 rounded-lg transition-colors"
          >
            {isEditing ? 'Cancel Editing' : 'Edit Profile'}
          </button>
          <button className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-sm py-2 rounded-lg transition-colors">
            Share Profile
          </button>
        </div>

        {/* Edit Form */}
        {isEditing && (
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-8 space-y-4">
            <h3 className="font-bold text-lg text-slate-900 mb-2">Edit Information</h3>
            
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Display Name</label>
              <input 
                type="text" 
                value={editUsername} 
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="John Doe"
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Handle</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-medium">@</span>
                <input 
                  type="text" 
                  value={editHandle} 
                  onChange={(e) => setEditHandle(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="johndoe"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Avatar URL</label>
              <input 
                type="text" 
                value={editAvatarUrl} 
                onChange={(e) => setEditAvatarUrl(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://example.com/avatar.jpg"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Bio</label>
              <textarea 
                value={editBio} 
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px] resize-none"
                placeholder="Tell us about yourself..."
              />
            </div>

            {saveError && (
              <div className="text-red-500 text-sm font-medium">{saveError}</div>
            )}

            <button 
              onClick={handleSaveProfile}
              disabled={saving}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 disabled:opacity-70"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        )}

        {/* Settings Section */}
        <div className="mt-6 mb-8">
          <h2 className="text-lg font-bold text-slate-900 mb-4 px-1">Settings</h2>
          
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-100">
            {/* Toggle 1 */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                </div>
                <span className="font-semibold text-slate-800">Push Notifications</span>
              </div>
              <button 
                onClick={() => setPushEnabled(!pushEnabled)}
                className={`w-12 h-6 rounded-full transition-colors relative ${pushEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-sm ${pushEnabled ? 'translate-x-6.5 left-0.5' : 'translate-x-0.5 left-0.5'}`} style={{ transform: pushEnabled ? 'translateX(24px)' : 'translateX(0)' }}></div>
              </button>
            </div>

            {/* Toggle 2 */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                </div>
                <span className="font-semibold text-slate-800">Dark Mode</span>
              </div>
              <button 
                onClick={() => setDarkModeEnabled(!darkModeEnabled)}
                className={`w-12 h-6 rounded-full transition-colors relative ${darkModeEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-sm ${darkModeEnabled ? 'translate-x-6.5 left-0.5' : 'translate-x-0.5 left-0.5'}`} style={{ transform: darkModeEnabled ? 'translateX(24px)' : 'translateX(0)' }}></div>
              </button>
            </div>
          </div>
        </div>

        {/* My Reported Issues Section */}
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-900 mb-4 px-1">My Reported Issues</h2>
          
          {loadingPosts ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-8 flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
          ) : userPosts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center flex flex-col items-center">
               <svg className="w-12 h-12 text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
               <h3 className="font-bold text-slate-700">No issues reported</h3>
               <p className="text-slate-500 text-sm mt-1">You haven't reported any civic issues yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {userPosts.map(post => (
                <div key={post.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col">
                  {post.image_url && (
                    <div className="w-full h-40 rounded-xl overflow-hidden mb-3 bg-slate-100">
                      <img src={post.image_url} alt="Reference" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <p className="text-slate-800 text-sm font-medium leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </p>
                  <div className="flex items-center justify-between mt-4">
                     <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">
                       {new Date(post.created_at).toLocaleDateString()}
                     </span>
                     {post.lat && post.lng && (
                       <span className="flex items-center gap-1 text-xs font-bold text-red-500">
                         <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                         Location Tagged
                       </span>
                     )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sign Out Button */}
        <div className="mt-8">
          <button 
            onClick={handleSignOut}
            className="w-full py-4 bg-white border border-red-200 text-red-600 font-bold rounded-2xl hover:bg-red-50 transition-colors flex items-center justify-center gap-2 active:scale-95 shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Sign Out
          </button>
        </div>

      </main>
    </div>
  );
}
