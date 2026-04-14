'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AuthorityPortal() {
  const router = useRouter();
  
  // Dummy data with localized state for dropdowns
  const [issues, setIssues] = useState([
    { id: 'ISS-001', location: 'Downtown District', description: 'Major pothole on Main St causing traffic slowdowns and potential damage.', upvotes: 342, status: 'Open' },
    { id: 'ISS-002', location: 'Oakwood Neighborhood', description: 'Streetlights out along main path for over two weeks, safety concern.', upvotes: 218, status: 'In Progress' },
    { id: 'ISS-003', location: 'Riverside Park', description: 'Illegal construction debris dumping reported at east gate.', upvotes: 156, status: 'Resolved' },
  ]);

  const handleStatusChange = (id: string, newStatus: string) => {
    setIssues(issues.map(issue => issue.id === id ? { ...issue, status: newStatus } : issue));
  };

  const statusStyles: Record<string, string> = {
    'Open': 'bg-red-50 text-red-700 border-red-200 focus:ring-red-500/20',
    'In Progress': 'bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-500/20',
    'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-500/20'
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 sm:px-8 py-5 flex items-center justify-between sticky top-0 z-10 shadow-lg">
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Civic<span className="text-blue-400">Post</span> <span className="text-slate-600 mx-3">|</span> <span className="text-slate-300 font-medium text-xl">Authority Portal</span>
        </h1>
        <button 
          onClick={() => router.push('/')}
          className="text-sm font-semibold text-slate-300 hover:text-white transition-colors px-5 py-2.5 rounded-xl hover:bg-slate-800 border border-slate-700 hover:border-slate-600 active:scale-95"
        >
          Logout
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 max-w-[1600px] mx-auto w-full">
        <div className="mb-10 mt-4">
          <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Issue Management Board</h2>
          <p className="text-slate-500 mt-3 text-lg font-medium max-w-2xl">Review and update the status of citizen-reported issues dynamically. All changes are synchronized with the citizen feed.</p>
        </div>

        {/* Data Table Container */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-5 px-6 font-bold text-xs text-slate-500 uppercase tracking-widest">Report ID</th>
                  <th className="py-5 px-6 font-bold text-xs text-slate-500 uppercase tracking-widest">Location</th>
                  <th className="py-5 px-6 font-bold text-xs text-slate-500 uppercase tracking-widest">Description</th>
                  <th className="py-5 px-6 font-bold text-xs text-slate-500 uppercase tracking-widest whitespace-nowrap">Citizen Upvotes</th>
                  <th className="py-5 px-6 font-bold text-xs text-slate-500 uppercase tracking-widest min-w-[180px]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {issues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/80 transition-colors relative group">
                    <td className="py-5 px-6 align-top">
                      <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-bold font-mono bg-slate-100 text-slate-700 border border-slate-200/60 shadow-sm">
                        {issue.id}
                      </span>
                    </td>
                    <td className="py-5 px-6 align-top text-sm font-bold text-slate-900">
                      {issue.location}
                    </td>
                    <td className="py-5 px-6 align-top text-sm text-slate-600 max-w-sm xl:max-w-lg">
                      <p className="line-clamp-2 leading-relaxed">{issue.description}</p>
                    </td>
                    <td className="py-5 px-6 align-top">
                      <div className="inline-flex items-center gap-1.5 font-bold text-slate-700 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-xl border border-blue-100">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" /></svg>
                        {issue.upvotes}
                      </div>
                    </td>
                    <td className="py-5 px-6 align-top">
                      <select 
                        value={issue.status}
                        onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                        className={`text-sm font-bold rounded-xl px-4 py-2 border-2 appearance-none cursor-pointer focus:outline-none focus:ring-4 transition-all w-full shadow-sm hover:shadow-md ${statusStyles[issue.status]}`}
                        style={{
                          backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                          backgroundPosition: 'right 0.75rem center',
                          backgroundRepeat: 'no-repeat',
                          backgroundSize: '1.25em 1.25em',
                          paddingRight: '2.5rem'
                        }}
                      >
                        <option value="Open" className="font-semibold text-slate-900">Open</option>
                        <option value="In Progress" className="font-semibold text-slate-900">In Progress</option>
                        <option value="Resolved" className="font-semibold text-slate-900">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-5 flex items-center justify-between text-sm font-medium text-slate-500">
            <span>Showing 3 of 3 active reports</span>
            <button className="text-blue-600 font-bold hover:text-blue-800 transition-colors">View Complete Archive &rarr;</button>
          </div>
        </div>
      </main>
    </div>
  );
}
