"use client";

import { useRef, useState } from "react";
import { MapPin, Sparkles } from "lucide-react";
import type { PublicProfile, SwipeDirection } from "@/types/profile";
import { ProfilePhoto } from "@/components/ProfilePhoto";

interface SwipeCardProps {
  profile: PublicProfile;
  positionLabel?: string;
  canGoPrev: boolean;
  canGoNext: boolean;
  disabled: boolean;
  exitingDirection: SwipeDirection | null;
  onSwipe: (direction: SwipeDirection) => void;
  onPrev: () => void;
  onNext: () => void;
}

const SWIPE_THRESHOLD_PX = 80;
const VERTICAL_THRESHOLD_PX = 65;
const FLICK_VELOCITY_PX_PER_MS = 0.45;

const PILL_COLORS = [
  "bg-[#EAE2FF] text-[#111111]",
  "bg-[#FFE4EE] text-[#111111]",
  "bg-[#E2FBE9] text-[#111111]",
  "bg-[#FFF3D6] text-[#111111]",
];

export function SwipeCard({
  profile,
  positionLabel,
  canGoPrev,
  canGoNext,
  disabled,
  exitingDirection,
  onSwipe,
  onPrev,
  onNext,
}: SwipeCardProps) {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    pointerId: number;
    startTime: number;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || exitingDirection) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported in synthetic test events
    }

    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
      startTime: Date.now(),
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !pointerStartRef.current || disabled || exitingDirection) {
      return;
    }
    if (e.pointerId !== pointerStartRef.current.pointerId) return;

    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    setDragOffset({ x: dx, y: dy });
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !pointerStartRef.current) return;
    if (e.pointerId !== pointerStartRef.current.pointerId) return;

    const finalX = e.clientX - pointerStartRef.current.x;
    const finalY = e.clientY - pointerStartRef.current.y;
    const elapsed = Math.max(1, Date.now() - pointerStartRef.current.startTime);
    const velX = Math.abs(finalX) / elapsed;
    const velY = Math.abs(finalY) / elapsed;

    pointerStartRef.current = null;
    setIsDragging(false);

    if (disabled || exitingDirection) {
      setDragOffset({ x: 0, y: 0 });
      return;
    }

    const isHorizontal = Math.abs(finalX) >= Math.abs(finalY);

    if (isHorizontal) {
      const isSwipeRight =
        finalX >= SWIPE_THRESHOLD_PX ||
        (finalX > 35 && velX >= FLICK_VELOCITY_PX_PER_MS);
      const isSwipeLeft =
        finalX <= -SWIPE_THRESHOLD_PX ||
        (finalX < -35 && velX >= FLICK_VELOCITY_PX_PER_MS);

      if (isSwipeRight) {
        onSwipe("like");
        return;
      }
      if (isSwipeLeft) {
        onSwipe("pass");
        return;
      }
    } else {
      const isSwipeUp =
        finalY <= -VERTICAL_THRESHOLD_PX ||
        (finalY < -30 && velY >= FLICK_VELOCITY_PX_PER_MS);
      const isSwipeDown =
        finalY >= VERTICAL_THRESHOLD_PX ||
        (finalY > 30 && velY >= FLICK_VELOCITY_PX_PER_MS);

      if (isSwipeUp && canGoNext) {
        setDragOffset({ x: 0, y: 0 });
        onNext();
        return;
      }
      if (isSwipeDown && canGoPrev) {
        setDragOffset({ x: 0, y: 0 });
        onPrev();
        return;
      }
    }

    setDragOffset({ x: 0, y: 0 });
  };

  const getTransformStyle = (): React.CSSProperties => {
    if (exitingDirection === "like") {
      return {
        transform: "translate3d(420px, -18px, 0) rotate(18deg)",
        opacity: 0,
        transition:
          "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease-out",
      };
    }

    if (exitingDirection === "pass") {
      return {
        transform: "translate3d(-420px, -18px, 0) rotate(-18deg)",
        opacity: 0,
        transition:
          "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease-out",
      };
    }

    if (isDragging) {
      const isHorizontal = Math.abs(dragOffset.x) >= Math.abs(dragOffset.y);
      if (isHorizontal) {
        const rotation = dragOffset.x * 0.05;
        return {
          transform: `translate3d(${dragOffset.x}px, ${dragOffset.y * 0.25}px, 0) rotate(${rotation}deg)`,
          transition: "none",
        };
      }
      return {
        transform: `translate3d(${dragOffset.x * 0.25}px, ${dragOffset.y * 0.7}px, 0)`,
        transition: "none",
      };
    }

    return {
      transform: "translate3d(0px, 0px, 0) rotate(0deg)",
      transition: "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
    };
  };

  const isHorizontalDrag = Math.abs(dragOffset.x) >= Math.abs(dragOffset.y);

  const likeOpacity =
    exitingDirection === "like"
      ? 1
      : isHorizontalDrag && dragOffset.x > 14
        ? Math.min(1, (dragOffset.x - 14) / (SWIPE_THRESHOLD_PX - 14))
        : 0;

  const passOpacity =
    exitingDirection === "pass"
      ? 1
      : isHorizontalDrag && dragOffset.x < -14
        ? Math.min(1, (-dragOffset.x - 14) / (SWIPE_THRESHOLD_PX - 14))
        : 0;

  const nextOpacity =
    !isHorizontalDrag && canGoNext && dragOffset.y < -14
      ? Math.min(1, (-dragOffset.y - 14) / (VERTICAL_THRESHOLD_PX - 14))
      : 0;

  const prevOpacity =
    !isHorizontalDrag && canGoPrev && dragOffset.y > 14
      ? Math.min(1, (dragOffset.y - 14) / (VERTICAL_THRESHOLD_PX - 14))
      : 0;

  return (
    <article
      data-testid="active-profile-card"
      aria-label={`${profile.name}, ${profile.age}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      style={getTransformStyle()}
      className="animate-card-enter relative flex-1 min-h-0 flex flex-col w-full rounded-2xl border-2 border-[#111111] bg-white shadow-[4px_4px_0px_#111111] overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
    >
      {/* Full uncropped portrait photo */}
      <div className="relative flex-1 min-h-[220px] w-full border-b-2 border-[#111111]">
        <ProfilePhoto
          src={profile.photo}
          name={profile.name}
          noCrop
          className="h-full w-full"
        />

        {/* Subtle bottom gradient for legible name/city */}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none z-10" />

        {/* Position counter pill */}
        {positionLabel && (
          <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-full border border-[#111111] bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#111111] shadow-[1px_1px_0px_#111111]">
            {positionLabel}
          </div>
        )}

        {/* LIKE stamp */}
        <div
          style={{ opacity: likeOpacity }}
          className="pointer-events-none absolute top-5 left-5 z-20 -rotate-12 rounded-xl border-2 border-[#111111] bg-[#FF3B7F] px-4 py-1.5 shadow-[2px_2px_0px_#111111]"
        >
          <span className="text-lg font-extrabold tracking-widest text-white">
            LIKE
          </span>
        </div>

        {/* PASS stamp */}
        <div
          style={{ opacity: passOpacity }}
          className="pointer-events-none absolute top-5 right-5 z-20 rotate-12 rounded-xl border-2 border-[#111111] bg-white px-4 py-1.5 shadow-[2px_2px_0px_#111111]"
        >
          <span className="text-lg font-extrabold tracking-widest text-[#111111]">
            PASS
          </span>
        </div>

        {/* NEXT (Up) stamp */}
        <div
          style={{ opacity: nextOpacity }}
          className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-20 rounded-full border-2 border-[#111111] bg-[#EAE2FF] px-4 py-1 shadow-[2px_2px_0px_#111111]"
        >
          <span className="text-xs font-extrabold tracking-wider text-[#111111]">
            NEXT ↑
          </span>
        </div>

        {/* PREV (Down) stamp */}
        <div
          style={{ opacity: prevOpacity }}
          className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 z-20 rounded-full border-2 border-[#111111] bg-[#FFF3D6] px-4 py-1 shadow-[2px_2px_0px_#111111]"
        >
          <span className="text-xs font-extrabold tracking-wider text-[#111111]">
            PREVIOUS ↓
          </span>
        </div>

        {/* Name, Age, City/College */}
        <div className="absolute bottom-0 inset-x-0 z-20 p-4 sm:p-5 text-white pointer-events-none">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[26px] font-extrabold tracking-tight leading-tight drop-shadow-sm">
              {profile.name}
            </h2>
            <span className="text-[22px] font-semibold text-white/95">
              {profile.age}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white/95">
            <MapPin className="h-4 w-4 shrink-0 text-[#FF3B7F]" />
            <span className="truncate">{profile.cityOrCollege}</span>
          </div>
        </div>
      </div>

      {/* Lively Coy Bio & Interests section */}
      <div className="shrink-0 bg-gradient-to-b from-[#FAF7FF] to-white px-4 py-3 sm:px-5 sm:py-3.5 space-y-2.5">
        <div className="flex items-start gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-[#FF3B7F] mt-0.5" />
          <p className="text-[14.5px] sm:text-[15px] leading-snug text-[#111111] font-semibold line-clamp-2">
            {profile.bio}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {profile.interests.map((interest, idx) => (
            <span
              key={interest}
              className={`inline-flex items-center rounded-full border border-[#111111]/25 px-3 py-0.5 text-[12.5px] font-bold ${
                PILL_COLORS[idx % PILL_COLORS.length]
              }`}
            >
              {interest}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
