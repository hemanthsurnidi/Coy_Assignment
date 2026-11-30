"use client";

import { Heart, MapPin, RefreshCw } from "lucide-react";
import type { MatchRecord } from "@/types/profile";
import { ProfilePhoto } from "@/components/ProfilePhoto";

interface MatchesViewProps {
  matches: MatchRecord[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onBackToDiscover: () => void;
}

export function MatchesView({
  matches,
  isLoading,
  error,
  onRetry,
  onBackToDiscover,
}: MatchesViewProps) {
  if (isLoading) {
    return (
      <div aria-label="Loading matches" className="space-y-3 w-full">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border-2 border-[#111111]/20 bg-zinc-50 p-3 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border-2 border-[#111111] bg-white p-6 text-center shadow-[3px_3px_0px_#111111]">
        <p className="text-sm font-semibold text-[#111111]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#FF3B7F] px-4 py-2 text-xs font-bold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try again
        </button>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div
        data-testid="matches-empty-state"
        className="rounded-2xl border-2 border-[#111111] bg-white p-7 text-center shadow-[4px_4px_0px_#111111]"
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#111111] bg-[#EAE2FF] text-[#FF3B7F]">
          <Heart className="h-6 w-6 fill-[#FF3B7F]" />
        </div>
        <h3 className="text-lg font-extrabold text-[#111111]">No matches yet</h3>
        <p className="mt-1.5 text-xs font-medium text-zinc-600 leading-relaxed">
          When you and someone else both like each other, they&apos;ll appear
          right here.
        </p>
        <button
          type="button"
          onClick={onBackToDiscover}
          className="mt-5 rounded-full border-2 border-[#111111] bg-[#FF3B7F] px-5 py-2.5 text-xs font-bold text-[#111111] shadow-[2px_2px_0px_#111111] transition hover:brightness-105 cursor-pointer"
        >
          Start Discovering
        </button>
      </div>
    );
  }

  return (
    <div data-testid="matches-list" className="space-y-3.5 w-full">
      {matches.map(({ id, profile }) => (
        <article
          key={id}
          data-testid={`match-card-${profile.id}`}
          className="overflow-hidden rounded-2xl border-2 border-[#111111] bg-white shadow-[3px_3px_0px_#111111]"
        >
          <div className="flex gap-3.5 p-3.5">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-[#111111] bg-[#EAE2FF]">
              <ProfilePhoto
                src={profile.photo}
                name={profile.name}
                className="h-full w-full"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-1.5">
                <h3 className="text-base font-extrabold tracking-tight text-[#111111] truncate">
                  {profile.name}
                </h3>
                <span className="text-sm font-semibold text-zinc-600">
                  {profile.age}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-zinc-500">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{profile.cityOrCollege}</span>
              </div>
              <p className="mt-1.5 text-xs leading-snug text-zinc-700 line-clamp-2">
                {profile.bio}
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-200 bg-[#FAFAFC] px-3.5 py-2 flex flex-wrap gap-1.5">
            {profile.interests.map((interest) => (
              <span
                key={interest}
                className="inline-flex items-center rounded-full border border-[#111111]/15 bg-[#EAE2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#111111]"
              >
                {interest}
              </span>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
