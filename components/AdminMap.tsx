'use client';

import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Link from 'next/link';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface PostLocation {
  id: string;
  lat: number;
  lng: number;
  content: string;
  image_url?: string;
  created_at: string;
  profiles: {
    username: string;
    avatar_url: string;
  };
}

export default function AdminMap({ posts }: { posts: PostLocation[] }) {
  // Debug: confirm data is arriving with coordinates
  console.log('Map Data:', posts);

  // Build the red pin icon INSIDE the component (client-only, after Leaflet is ready)
  // className must NOT be empty — Leaflet needs its default wrapper styles for positioning
  const redPinIcon = L.divIcon({
    className: 'civic-red-pin',
    html: `<div style="
      width: 22px;
      height: 22px;
      background: #ef4444;
      border: 3px solid #ffffff;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 3px 10px rgba(0,0,0,0.5);
    "></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -24],
  });

  return (
    <MapContainer
      center={[20.5937, 78.9629]}
      zoom={5}
      scrollWheelZoom={true}
      style={{ height: '100%', width: '100%', zIndex: 0 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      {posts.map((post) => (
        <Marker key={post.id} position={[post.lat, post.lng]} icon={redPinIcon}>
          <Popup className="custom-popup">
            <div className="flex flex-col gap-2 max-w-[220px] w-max font-sans pb-1 pt-1">
              {/* User Bar */}
              <div className="flex items-center gap-2 mb-1">
                <div className="w-7 h-7 bg-slate-200 rounded-full overflow-hidden shrink-0 border border-slate-300">
                  {post.profiles?.avatar_url ? (
                    <img src={post.profiles.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-blue-500 flex items-center justify-center text-white text-[11px] font-bold">
                      {post.profiles?.username?.substring(0, 2).toUpperCase() || 'CV'}
                    </div>
                  )}
                </div>
                <span className="font-bold text-slate-800 text-[13px] truncate">
                  {post.profiles?.username || 'Citizen'}
                </span>
              </div>

              {/* Attached Media */}
              {post.image_url && (
                <div className="w-full h-28 rounded-lg overflow-hidden bg-slate-100 shadow-sm border border-slate-200">
                  <img src={post.image_url} alt="Issue" className="w-full h-full object-cover" />
                </div>
              )}

              {/* Report Snippet */}
              <p className="text-slate-600 text-[13px] font-medium leading-tight mt-1 border-l-2 border-amber-500 pl-2">
                {post.content.length > 70 ? post.content.substring(0, 70) + '...' : post.content}
              </p>

              {/* Timestamp */}
              <div className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {new Date(post.created_at).toLocaleDateString()}
              </div>

              {/* Review Link Button */}
              <Link
                href={`/post/${post.id}`}
                className="mt-3 w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 rounded-lg text-center transition-colors shadow-md block"
              >
                Review Issue &rarr;
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
