'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { containsProhibitedWords } from '../../lib/contentFilter';
import dynamic from 'next/dynamic';

const DraggableMap = dynamic(() => import('../../components/DraggableMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[300px] w-full bg-slate-100 rounded-xl animate-pulse flex items-center justify-center text-slate-400 font-semibold border border-slate-200">
      Loading Interactive Map...
    </div>
  )
});

export default function CreatePost() {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  };

  // Protect route
  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
      }
    };
    checkUser();
  }, [router]);

  const getLocation = () => {
    setIsFetchingLocation(true);
    setErrorMsg('');
    
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      setIsFetchingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLng(position.coords.longitude);
        setIsFetchingLocation(false);
      },
      (error) => {
        setErrorMsg('Unable to retrieve your location. Please check your browser permissions.');
        setIsFetchingLocation(false);
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (content.trim().length < 10) {
      setErrorMsg('Post must be at least 10 characters long to ensure relevance.');
      return;
    }

    if (containsProhibitedWords(content)) {
      setErrorMsg('Your post contains inappropriate language and cannot be published.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      let imageUrl = null;
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('post-images')
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from('post-images')
          .getPublicUrl(filePath);
          
        imageUrl = data.publicUrl;
      }

      const payload: any = {
        user_id: user.id,
        content: content,
      };

      if (lat !== null && lng !== null) {
        payload.lat = lat;
        payload.lng = lng;
      }
      
      if (imageUrl) {
        payload.image_url = imageUrl;
      }

      const { error } = await supabase.from('posts').insert(payload);

      if (error) throw error;

      router.push('/');
    } catch (error: any) {
      setErrorMsg(error.message || 'Failed to submit post.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans flex flex-col">
      {/* Header */}
      <header className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-3 flex items-center justify-between z-40">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => router.push('/')} 
            className="text-slate-800 hover:bg-slate-100 p-2 rounded-full transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <span className="font-bold text-slate-900 tracking-tight text-lg">Report Issue</span>
        </div>
        <button 
          onClick={handleSubmit} 
          disabled={isSubmitting || !content.trim()}
          className="text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 px-5 py-1.5 rounded-full font-bold transition shadow-sm active:scale-95"
        >
          {isSubmitting ? 'Posting...' : 'Post'}
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-xl mx-auto w-full flex-grow p-4 flex flex-col gap-6">
        
        {/* Form Body Setup */}
        <div className="flex flex-col gap-4">
          <div className="flex gap-4 items-start">
            <div className="w-10 h-10 bg-slate-200 rounded-full flex-shrink-0 flex items-center justify-center border border-slate-300">
               <svg className="w-5 h-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
            </div>
            <textarea
              className="w-full bg-transparent resize-none outline-none text-slate-900 text-lg placeholder-slate-400 min-h-[150px] leading-relaxed"
              placeholder="What's happening in your community?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              autoFocus
            />
          </div>
        </div>

        {/* Media Upload Section */}
        <div className="border-t border-slate-100 pt-6">
          <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            Attach Image
          </h3>
          
          <label className="w-full flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-colors group relative overflow-hidden min-h-[140px]">
            {imagePreviewUrl ? (
              <div className="absolute inset-0">
                <img src={imagePreviewUrl} alt="Preview" className="w-full h-full object-cover opacity-60" />
                <div className="absolute inset-0 bg-slate-900/20 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="bg-slate-900/70 text-white px-4 py-2 rounded-full font-semibold text-sm backdrop-blur-sm">Click to change photo</span>
                </div>
              </div>
            ) : (
              <>
                <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-500 mb-3 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                <span className="text-slate-500 font-semibold group-hover:text-blue-600 transition-colors">Upload a photo</span>
              </>
            )}
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>
        </div>

        {/* Location Section */}
        <div className="border-t border-slate-100 pt-6">
          <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            Location Tag
          </h3>

          {!lat || !lng ? (
            <button
              onClick={getLocation}
              disabled={isFetchingLocation}
              className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-500 font-semibold hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50 transition-colors flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isFetchingLocation ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  Getting Location...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                  Get Current Location
                </>
              )}
            </button>
          ) : (
            <div className="relative border-2 border-slate-100 rounded-[1rem] p-1 bg-white shadow-sm overflow-hidden group flex flex-col gap-2">
              <div className="bg-blue-50 text-blue-700 text-sm font-semibold p-3 rounded-lg flex items-center gap-2">
                <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                Hint: You can drag the marker to adjust the exact location!
              </div>
              <div className="relative w-full">
                <DraggableMap lat={lat} lng={lng} setLat={setLat} setLng={setLng} />
                <button 
                  onClick={() => { setLat(null); setLng(null); }}
                  className="absolute top-3 right-3 bg-white p-2 rounded-full shadow-md text-slate-600 hover:text-red-500 transition-colors z-[1000] active:scale-95 border border-slate-100"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm font-medium">
              {errorMsg}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
