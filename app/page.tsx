'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';

const DUMMY_ISSUES = [
  {
    id: 1,
    title: 'Potholes on Main Street',
    location: 'Downtown District',
    description: 'Multiple deep potholes causing traffic slowdowns and potential vehicle damage near the central intersection.',
    upvotes: 342,
    image: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 2,
    title: 'Broken Streetlights',
    location: 'Oakwood Neighborhood',
    description: 'Streetlights have been completely out for two weeks, reducing visibility and safety for pedestrians at night.',
    upvotes: 218,
    image: 'https://images.unsplash.com/photo-1582216508930-1b2ad157ecdb?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 3,
    title: 'Illegal Dumping',
    location: 'Riverside Park',
    description: 'Large amount of construction debris abandoned near the East entrance of the park.',
    upvotes: 156,
    image: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&q=80&w=600'
  }
];

export default function AuthWallPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const router = useRouter();

  const handleAuthAction = () => {
    setIsModalOpen(true);
  };

  const handleCitizenLogin = async () => {
    setAuthError('');
    if (!email || !password) return setAuthError("Please enter email and password.");
    setIsLoading(true);
    
    // Attempt Sign In first
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (signInError) {
      // If Sign In fails, attempt Sign Up
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });
      
      setIsLoading(false);
      
      if (signUpError) {
        setAuthError(signUpError.message);
      } else {
        router.push('/feed');
      }
    } else {
      setIsLoading(false);
      router.push('/feed');
    }
  };

  const handleAuthorityLogin = async () => {
    setAuthError('');
    if (!email || !password) return setAuthError("Please enter email and password.");
    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setIsLoading(false);

    if (error) {
      setAuthError(`Login Error: ${error.message}`);
    } else {
      router.push('/admin');
    }
  };

  return (
    <main className="relative min-h-screen bg-slate-50 font-sans overflow-x-hidden">
      {/* Animated Glowing Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-br from-blue-50 via-white to-teal-50">
        <div 
          className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-blue-300/20 blur-[100px] mix-blend-multiply animate-pulse" 
          style={{ animationDuration: '7s' }} 
        />
        <div 
          className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-teal-300/20 blur-[100px] mix-blend-multiply animate-pulse" 
          style={{ animationDuration: '10s' }} 
        />
      </div>

      <div className="relative z-10 flex flex-col items-center pt-16 pb-32 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12 max-w-2xl">
          <h1 className="text-5xl font-extrabold text-slate-900 tracking-tight mb-4 drop-shadow-sm">
            Civic<span className="text-blue-600">Post</span>
          </h1>
          <p className="text-lg text-slate-600 font-medium">
            Empowering citizens to report, track, and resolve local issues together.
          </p>
        </div>

        {/* Read-Only Feed */}
        <div className="w-full max-w-3xl space-y-8">
          <div className="flex items-center justify-between px-2 cursor-default">
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <span className="text-amber-500 text-3xl leading-none">&starf;</span> Top Rated Issues
            </h2>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-white px-3 py-1.5 rounded-full shadow-sm border border-slate-100">
              Live Feed
            </span>
          </div>

          {DUMMY_ISSUES.map((issue) => (
            <div 
              key={issue.id} 
              className="group bg-white/70 backdrop-blur-md border border-white/50 rounded-3xl overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] transition-all duration-300 transform hover:-translate-y-1"
            >
              <div className="flex flex-col sm:flex-row">
                {/* Image Section */}
                <div className="sm:w-2/5 h-60 sm:h-auto overflow-hidden relative">
                  <div className="absolute inset-0 bg-slate-200 animate-pulse" />
                  <img 
                    src={issue.image} 
                    alt={issue.title} 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  />
                </div>
                
                {/* Content Section */}
                <div className="p-6 sm:p-8 sm:w-3/5 flex flex-col justify-between bg-gradient-to-br from-white/90 to-white/50">
                  <div>
                    <div className="flex items-center gap-1.5 text-blue-600 text-sm font-bold mb-3 uppercase tracking-wide">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                      {issue.location}
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2 leading-tight">
                      {issue.title}
                    </h3>
                    <p className="text-slate-600 leading-relaxed line-clamp-3">
                      {issue.description}
                    </p>
                  </div>
                  
                  {/* Action Section */}
                  <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4">
                    <button 
                      onClick={handleAuthAction}
                      className="group/btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-2 border-slate-100 bg-white text-slate-700 font-semibold transition-all hover:border-blue-200 hover:text-blue-600 shadow-sm hover:shadow-md active:scale-95"
                    >
                      <svg className="w-5 h-5 text-slate-400 group-hover/btn:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                      </svg>
                      {issue.upvotes}
                    </button>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest bg-slate-50 px-2 py-1 rounded">Read Only</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sticky Bottom "Report an Issue" Button */}
      <div className="fixed bottom-10 left-0 right-0 z-30 flex justify-center px-4 pointer-events-none">
        <button 
          onClick={handleAuthAction}
          className="pointer-events-auto group relative inline-flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-bold text-lg tracking-wide transition-all duration-300 transform hover:-translate-y-1 active:scale-95 shadow-[0_10px_40px_-10px_rgba(37,99,235,0.7)] hover:shadow-[0_20px_50px_-10px_rgba(37,99,235,0.8)] overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <svg className="w-6 h-6 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          <span className="relative z-10">Report an Issue</span>
        </button>
      </div>

      {/* Login Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />
          
          <div className="relative bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden transform transition-all border border-white/20">
            {/* Modal Header & Close */}
            <div className="absolute top-0 right-0 p-4">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-8 sm:p-10 text-center">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <svg className="w-10 h-10 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-11a1 1 0 112 0v2h2a1 1 0 110 2h-2v2a1 1 0 11-2 0v-2H7a1 1 0 110-2h2V7z" clipRule="evenodd" />
                </svg>
              </div>
              
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4 tracking-tight leading-tight">
                Join CivicPost to make a difference in your city.
              </h3>
              
              <div className="w-12 h-1 bg-blue-500 mx-auto rounded-full mb-6" />
              
              <div className="space-y-4 w-full mb-6 text-left">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Email Address</label>
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="citizen@example.com"
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium text-slate-900 placeholder-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5 ml-1">Password</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium text-slate-900 placeholder-slate-400"
                  />
                </div>
              </div>
              
              <div className="space-y-4 w-full">
                <button 
                  onClick={handleCitizenLogin}
                  disabled={isLoading}
                  className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-lg rounded-2xl shadow-[0_8px_20px_-6px_rgba(37,99,235,0.5)] hover:shadow-[0_12px_25px_-6px_rgba(37,99,235,0.6)] disabled:shadow-none transition-all transform hover:-translate-y-0.5 active:scale-95 disabled:active:scale-100 disabled:hover:translate-y-0 flex justify-center items-center gap-2"
                >
                  {isLoading ? (
                    <><svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Loading...</>
                  ) : "Citizen Sign Up & Login"}
                </button>
                <button 
                  onClick={handleAuthorityLogin}
                  disabled={isLoading}
                  className="w-full py-4 px-6 bg-white border-2 border-slate-200 hover:border-blue-200 hover:bg-blue-50 disabled:border-slate-100 disabled:text-slate-400 text-slate-700 hover:text-blue-700 font-bold text-lg rounded-2xl transition-all active:scale-95 disabled:active:scale-100 disabled:hover:bg-white"
                >
                  {isLoading ? "Please Wait..." : "Authority Login"}
                </button>
                
                {authError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm font-semibold rounded-xl text-center">
                    {authError}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
