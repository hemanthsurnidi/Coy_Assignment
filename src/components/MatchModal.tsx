"use client";

import { Heart, Sparkles } from "lucide-react";
import type { MatchRecord } from "@/types/profile";
import { ProfilePhoto } from "@/components/ProfilePhoto";

interface MatchModalProps {
  match: MatchRecord;
  onContinue: () => void;
  onViewMatches: () => void;
}

export function MatchModal({
  match,
  onContinue,
  onViewMatches,
}: MatchModalProps) {
  const { profile } = match;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
      data-testid="match-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-xs"
    >
      <div className="animate-match-pop relative w-full max-w-[360px] overflow-hidden rounded-2xl border-2 border-[#111111] bg-white shadow-[5px_5px_0px_#111111]">
        {/* Lavender top banner matching Coy card header */}
        <div className="border-b-2 border-[#111111] bg-[#EAE2FF] px-5 py-4 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#111111] bg-white px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#111111]">
            <Sparkles className="h-3 w-3 text-[#FF3B7F]" />
            Mutual Match
          </div>
          <h2
            id="match-modal-title"
            className="mt-2 text-2xl font-extrabold tracking-tight text-[#111111]"
          >
            It&apos;s a match!
          </h2>
        </div>

        <div className="p-5 text-center">
          <p className="text-xs font-medium leading-relaxed text-zinc-600">
            You both liked each other. Some connections are meant to happen!
          </p>

          {/* Matched profile avatar */}
          <div className="relative mx-auto my-5 w-fit">
            <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-[#111111] shadow-[3px_3px_0px_#111111]">
              <ProfilePhoto
                src={profile.photo}
                name={profile.name}
                className="h-full w-full"
              />
            </div>
            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#111111] bg-[#FF3B7F] text-white shadow-[1px_1px_0px_#111111]">
              <Heart className="h-4 w-4 fill-white" />
            </div>
          </div>

          <p className="text-lg font-extrabold tracking-tight text-[#111111]">
            {profile.name}, {profile.age}
          </p>
          <p className="text-xs font-medium text-zinc-500 mt-0.5">
            {profile.cityOrCollege}
          </p>

          {/* Actions */}
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onViewMatches}
              className="w-full rounded-full border-2 border-[#111111] bg-[#FF3B7F] px-5 py-2.5 text-sm font-bold text-[#111111] shadow-[2px_2px_0px_#111111] transition hover:brightness-105 active:translate-y-[1px] cursor-pointer"
            >
              View Matches
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="w-full rounded-full border-2 border-[#111111] bg-white px-5 py-2.5 text-sm font-bold text-[#111111] transition hover:bg-zinc-50 active:translate-y-[1px] cursor-pointer"
            >
              Keep Discovering
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
