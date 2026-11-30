"use client";

import { useState } from "react";

interface ProfilePhotoProps {
  src: string;
  name: string;
  className?: string;
  noCrop?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfilePhoto({
  src,
  name,
  className = "",
  noCrop = false,
}: ProfilePhotoProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={`${name}'s profile photo`}
        className={`flex items-center justify-center bg-gradient-to-br from-[#FF3B7F] via-pink-500 to-fuchsia-600 text-white font-semibold select-none ${className}`}
      >
        <span className="text-4xl tracking-tight drop-shadow-sm">
          {getInitials(name)}
        </span>
      </div>
    );
  }

  if (noCrop) {
    return (
      <div className={`relative overflow-hidden bg-[#181424] ${className}`}>
        {/* Blurred ambient fill so there are no harsh bars */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-55 select-none pointer-events-none"
          draggable={false}
        />
        {/* Full uncropped foreground portrait */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${name}'s profile photo`}
          className="relative z-10 h-full w-full object-contain select-none pointer-events-none"
          draggable={false}
          onError={() => setHasError(true)}
        />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${name}'s profile photo`}
      className={`object-cover object-[50%_20%] select-none pointer-events-none ${className}`}
      draggable={false}
      onError={() => setHasError(true)}
    />
  );
}
