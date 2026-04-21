'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, LogOut, Moon, Sun, Lock, Shield, 
  UserCircle, Smartphone, Mail, EyeOff, Save, Camera
} from 'lucide-react';

export default function SettingsHub() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  // Unified Base State
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  // Profile Mapping
  const [userId, setUserId] = useState<string | null>(null);
  
  // Legacy Profile Editors (Username, Handle, Bio, Avatar) + Email/Phone
  const [editUsername, setEditUsername] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [emailStr, setEmailStr] = useState('');
  
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Local Toggle States
  const [isPrivate, setIsPrivate] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
    const fetchSession = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) {
        router.replace('/login');
        return;
      }
      setUserId(user.id);
      setEmailStr(user.email || '');

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (profile) {
        setEditUsername(profile.username || '');
        setEditHandle(profile.handle || '');
        setEditBio(profile.bio || '');
        setEditAvatarUrl(profile.avatar_url || '');
      }

      setLoading(false);
    };
    fetchSession();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploadingAvatar(true);
      setSaveError('');
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }
      
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}_profile.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file);

      if (uploadError) {
        throw uploadError;
      }
      
      const { data: publicUrlData } = supabase.storage
         .from('avatars')
         .getPublicUrl(fileName);

      if (publicUrlData) {
         setEditAvatarUrl(publicUrlData.publicUrl);
         
         if (userId) {
            await supabase.from('profiles').update({ avatar_url: publicUrlData.publicUrl }).eq('id', userId);
         }
      }
    } catch (error: any) {
      setSaveError(error.message || 'Error uploading file.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const executeUpdateProfile = async () => {
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    
    if (!editUsername.trim() || !editHandle.trim()) {
      setSaveError('Username and handle are required.');
      setSaving(false);
      return;
    }

    const cleanHandle = editHandle.startsWith('@') ? editHandle.substring(1) : editHandle;

    try {
      if (!userId) throw new Error("Not authenticated");

      const { data: existingHandle } = await supabase
        .from('profiles')
        .select('id')
        .eq('handle', cleanHandle)
        .neq('id', userId)
        .single();

      if (existingHandle) {
        setSaveError('This handle is already taken. Please choose another.');
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          username: editUsername,
          handle: cleanHandle,
          bio: editBio,
          avatar_url: editAvatarUrl,
        })
        .eq('id', userId);

      if (error) throw error;
      setSaveSuccess('Profile updated successfully!');
    } catch (error: any) {
      setSaveError(error.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Helper menu components
  const MenuToggle = ({ icon: Icon, title, desc, isOn, onToggle }: any) => (
    <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-slate-800 dark:text-slate-100 text-[15px]">{title}</span>
          {desc && <span className="text-xs text-slate-500 font-medium">{desc}</span>}
        </div>
      </div>
      <button 
        onClick={onToggle}
        className={`w-12 h-6 rounded-full transition-colors relative shadow-inner ${isOn ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
      >
        <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-sm ${isOn ? 'translate-x-6 left-0.5' : 'translate-x-0.5 left-0.5'}`} />
      </button>
    </div>
  );

  const MenuBlock = ({ icon: Icon, title, rightText, onClick }: any) => (
    <div onClick={onClick} className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors active:scale-[0.99]">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
          <Icon className="w-5 h-5" />
        </div>
        <span className="font-bold text-slate-800 dark:text-slate-100 text-[15px]">{title}</span>
      </div>
      <div className="flex items-center gap-2">
         {rightText && <span className="text-sm font-medium text-slate-400">{rightText}</span>}
         <ChevronRight className="w-4 h-4 text-slate-300" />
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans pb-24 md:pb-8">
      
      {/* Header */}
      <header className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between z-40">
        <button onClick={() => activeMenu ? setActiveMenu(null) : router.back()} className="text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-full transition active:scale-95">
          <ArrowLeft className="w-5 h-5" strokeWidth={2.5} />
        </button>
        <span className="font-bold text-slate-900 dark:text-white tracking-tight text-lg absolute left-1/2 -translate-x-1/2">
          {activeMenu ? activeMenu : 'Settings'}
        </span>
        <div className="w-9" />
      </header>

      <main className="max-w-xl mx-auto w-full pt-4 px-4 flex flex-col gap-6">

        <AnimatePresence mode="wait">
          {!activeMenu ? (
            <motion.div 
               key="main-menu"
               initial={{ opacity: 0, x: -20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="flex flex-col gap-6"
            >
              
              {/* SECTION: Profile & Identity */}
              <section>
                 <h2 className="text-[13px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-2 mb-2">Identity</h2>
                 <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <MenuBlock icon={UserCircle} title="Personal Info" rightText="Edit Bio, Avatar" onClick={() => setActiveMenu('Personal Info')} />
                 </div>
              </section>

              {/* SECTION: Appearance */}
              <section>
                 <h2 className="text-[13px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-2 mb-2">Display</h2>
                 <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    {mounted && (
                       <MenuToggle 
                          icon={theme === 'dark' ? Moon : Sun} 
                          title="Dark Mode" 
                          desc="Toggle interface theme"
                          isOn={theme === 'dark'} 
                          onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')} 
                       />
                    )}
                 </div>
              </section>

              {/* SECTION: Privacy & Security */}
              <section>
                 <h2 className="text-[13px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-2 mb-2">Security</h2>
                 <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <MenuToggle 
                       icon={EyeOff} 
                       title="Private Account" 
                       desc="Only supporters see reports"
                       isOn={isPrivate} 
                       onToggle={() => setIsPrivate(!isPrivate)} 
                    />
                    <MenuBlock icon={Lock} title="Password & Security" onClick={() => alert('Security suite coming soon.')} />
                 </div>
              </section>

              {/* SECTION: Danger Zone */}
              <section className="mt-4">
                 <motion.button 
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSignOut}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-center gap-2 text-red-600 font-bold hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors shadow-sm"
                 >
                    <LogOut className="w-5 h-5" /> Log Out
                 </motion.button>
              </section>

            </motion.div>

          ) : activeMenu === 'Personal Info' ? (

            <motion.div 
               key="edit-profile"
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: 20 }}
               className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-4"
            >
               {/* Contact Core */}
               <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 px-1 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5"/> Account Email</label>
                  <input type="email" disabled value={emailStr} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl cursor-not-allowed font-medium" />
               </div>

               <div className="w-full h-px bg-slate-100 dark:bg-slate-800 my-4" />

               <div>
                 <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 px-1">Display Name</label>
                 <input 
                   type="text" 
                   value={editUsername} 
                   onChange={(e) => setEditUsername(e.target.value)}
                   className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium shadow-inner"
                   placeholder="John Doe"
                 />
               </div>
               
               <div>
                 <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 px-1">Handle</label>
                 <div className="relative">
                   <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 font-bold tracking-widest">@</span>
                   <input 
                     type="text" 
                     value={editHandle} 
                     onChange={(e) => setEditHandle(e.target.value)}
                     className="w-full pl-9 pr-4 py-3 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium shadow-inner"
                     placeholder="johndoe"
                   />
                 </div>
               </div>

               <div>
                 <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 px-1">Profile Photo</label>
                 <div className="flex items-center gap-4">
                    <div className="w-[72px] h-[72px] rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden border-2 border-slate-200 dark:border-slate-700 shrink-0 shadow-sm relative group">
                       {editAvatarUrl ? (
                          <img src={editAvatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                       ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400"><UserCircle className="w-8 h-8"/></div>
                       )}
                       <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity ${uploadingAvatar ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                           {uploadingAvatar ? (
                             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                           ) : (
                             <Camera className="w-6 h-6 text-white" />
                           )}
                       </div>
                       <input 
                         type="file" 
                         accept="image/*" 
                         className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                         onChange={uploadAvatar}
                         disabled={uploadingAvatar}
                       />
                    </div>
                    
                    <div className="flex flex-col">
                       <button type="button" className="text-sm rounded hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-1 -ml-2 font-bold text-blue-600 dark:text-blue-400 relative overflow-hidden text-left focus:outline-none">
                          {uploadingAvatar ? 'Finalizing Sync...' : 'Upload New Photo'}
                          <input 
                             type="file" 
                             accept="image/*" 
                             className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                             onChange={uploadAvatar}
                             disabled={uploadingAvatar}
                          />
                       </button>
                       <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">JPG, GIF or PNG formats.</span>
                    </div>
                 </div>
               </div>

               <div>
                 <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 px-1">Biography</label>
                 <textarea 
                   maxLength={150}
                   value={editBio} 
                   onChange={(e) => setEditBio(e.target.value)}
                   className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px] resize-none transition-all font-medium shadow-inner"
                   placeholder="Tell us about yourself..."
                 />
                 <span className="text-xs font-bold text-slate-400 float-right pt-1">{editBio.length}/150</span>
               </div>

               {saveError && (
                 <div className="text-red-500 text-sm font-bold bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-200 dark:border-red-800/30">{saveError}</div>
               )}
               {saveSuccess && (
                 <div className="text-green-600 text-sm font-bold bg-green-50 dark:bg-green-900/20 p-3 rounded-xl border border-green-200 dark:border-green-800/30">{saveSuccess}</div>
               )}

               <motion.button 
                 whileTap={{ scale: 0.95 }}
                 onClick={executeUpdateProfile}
                 disabled={saving}
                 className="w-full mt-4 bg-gradient-to-tr from-blue-600 to-indigo-500 hover:from-blue-700 hover:to-indigo-600 text-white font-extrabold py-3.5 rounded-xl transition-colors flex justify-center items-center gap-2 shadow-md disabled:opacity-70"
               >
                 {saving ? 'Synchronizing Node...' : <><Save className="w-4 h-4"/> Save Identity Defaults</>}
               </motion.button>
            </motion.div>
          ) : null}
        </AnimatePresence>

      </main>
    </motion.div>
  );
}

// Subcomponent stub
const ChevronRight = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
);
