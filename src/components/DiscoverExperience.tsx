"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Heart,
  RefreshCw,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type {
  FeedResponse,
  MatchRecord,
  MatchesResponse,
  PublicProfile,
  SwipeDirection,
  SwipeResponse,
} from "@/types/profile";
import { SwipeCard } from "@/components/SwipeCard";
import { MatchModal } from "@/components/MatchModal";
import { MatchesView } from "@/components/MatchesView";

type DiscoverSubTab = "browse" | "matches";

export function DiscoverExperience() {
  const [subTab, setSubTab] = useState<DiscoverSubTab>("browse");

  // Feed state
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFeedLoading, setIsFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Matches state
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [isMatchesLoading, setIsMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState<string | null>(null);

  // Swipe interaction state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [exitingDirection, setExitingDirection] =
    useState<SwipeDirection | null>(null);
  const [swipeError, setSwipeError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    direction: SwipeDirection;
    name: string;
  } | null>(null);
  const [activeMatchModal, setActiveMatchModal] = useState<MatchRecord | null>(
    null
  );

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadFeed = useCallback(async () => {
    setIsFeedLoading(true);
    setFeedError(null);
    try {
      const res = await fetch("/feed", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Could not load discovery profiles.");
      }
      const data = (await res.json()) as FeedResponse;
      if (!Array.isArray(data.profiles)) {
        throw new Error("Unexpected response from discovery feed.");
      }
      setProfiles(data.profiles);
    } catch (err) {
      setFeedError(
        err instanceof Error ? err.message : "Failed to load discovery feed."
      );
    } finally {
      setIsFeedLoading(false);
    }
  }, []);

  const loadMatches = useCallback(async () => {
    setIsMatchesLoading(true);
    setMatchesError(null);
    try {
      const res = await fetch("/matches", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Could not load your matches.");
      }
      const data = (await res.json()) as MatchesResponse;
      if (!Array.isArray(data.matches)) {
        throw new Error("Unexpected response from matches.");
      }
      setMatches(data.matches);
    } catch (err) {
      setMatchesError(
        err instanceof Error ? err.message : "Failed to load matches."
      );
    } finally {
      setIsMatchesLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const [feedRes, matchesRes] = await Promise.all([
          fetch("/feed", { cache: "no-store" }),
          fetch("/matches", { cache: "no-store" }),
        ]);

        if (!active) return;

        if (!feedRes.ok) {
          setFeedError("Could not load discovery profiles.");
        } else {
          const feedData = (await feedRes.json()) as FeedResponse;
          setProfiles(Array.isArray(feedData.profiles) ? feedData.profiles : []);
        }

        if (!matchesRes.ok) {
          setMatchesError("Could not load your matches.");
        } else {
          const matchesData = (await matchesRes.json()) as MatchesResponse;
          setMatches(
            Array.isArray(matchesData.matches) ? matchesData.matches : []
          );
        }
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error ? err.message : "Failed to load data.";
        setFeedError(message);
        setMatchesError(message);
      } finally {
        if (active) {
          setIsFeedLoading(false);
          setIsMatchesLoading(false);
        }
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const safeIndex =
    profiles.length === 0 ? 0 : Math.min(currentIndex, profiles.length - 1);
  const currentProfile = profiles[safeIndex] ?? null;
  const canGoPrev = safeIndex > 0;
  const canGoNext = safeIndex < profiles.length - 1;

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) =>
      profiles.length === 0 ? 0 : Math.min(profiles.length - 1, prev + 1)
    );
  }, [profiles.length]);

  const showFeedback = (direction: SwipeDirection, name: string) => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    setFeedbackBanner({ direction, name });
    feedbackTimerRef.current = setTimeout(() => {
      setFeedbackBanner(null);
    }, 1600);
  };

  const handleSwipe = useCallback(
    async (direction: SwipeDirection) => {
      if (!currentProfile || isSubmitting || exitingDirection) return;

      const targetProfile = currentProfile;
      setIsSubmitting(true);
      setSwipeError(null);
      setExitingDirection(direction);

      try {
        const [res] = await Promise.all([
          fetch("/swipe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              profileId: targetProfile.id,
              direction,
            }),
          }),
          // Allow exit animation to complete smoothly
          new Promise((resolve) => setTimeout(resolve, 260)),
        ]);

        const data = (await res.json()) as SwipeResponse & { error?: string };

        if (!res.ok) {
          // If already swiped (409), remove stale card from local feed and refresh
          if (res.status === 409) {
            setProfiles((prev) =>
              prev.filter((p) => p.id !== targetProfile.id)
            );
            return;
          }
          throw new Error(data.error || "Could not save your swipe.");
        }

        // Remove swiped profile from feed
        setProfiles((prev) => {
          const nextList = prev.filter((p) => p.id !== targetProfile.id);
          setCurrentIndex((idx) =>
            nextList.length === 0 ? 0 : Math.min(idx, nextList.length - 1)
          );
          return nextList;
        });
        showFeedback(direction, targetProfile.name);

        if (data.matched && data.match) {
          const newMatch = data.match;
          setMatches((prev) => {
            if (prev.some((m) => m.id === newMatch.id)) return prev;
            return [newMatch, ...prev];
          });
          setActiveMatchModal(newMatch);
        }
      } catch (err) {
        setSwipeError(
          err instanceof Error
            ? err.message
            : "Something went wrong while recording your swipe."
        );
      } finally {
        setExitingDirection(null);
        setIsSubmitting(false);
      }
    },
    [currentProfile, exitingDirection, isSubmitting]
  );

  // Keyboard support (Left/Right = Pass/Like, Up/Down = Next/Previous)
  useEffect(() => {
    if (subTab !== "browse" || activeMatchModal || !currentProfile) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleSwipe("like");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        void handleSwipe("pass");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    subTab,
    activeMatchModal,
    currentProfile,
    handleSwipe,
    handleNext,
    handlePrev,
  ]);

  return (
    <section
      aria-label="Discover"
      className="flex-1 min-h-0 flex w-full flex-col items-center pt-1 pb-2"
    >
      {/* Secondary navigation: Discover vs Matches (Coy pill style) */}
      <div className="shrink-0 mb-2.5 grid w-full grid-cols-2 rounded-full border-2 border-[#111111] bg-[#EAE2FF]/60 p-1">
        <button
          type="button"
          onClick={() => setSubTab("browse")}
          className={`inline-flex items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition cursor-pointer ${
            subTab === "browse"
              ? "bg-white text-[#111111] border border-[#111111] shadow-[1px_1px_0px_#111111]"
              : "text-zinc-600 hover:text-[#111111]"
          }`}
        >
          <Sparkles className="h-4 w-4 text-[#FF3B7F]" />
          Discover
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab("matches");
            void loadMatches();
          }}
          className={`inline-flex items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition cursor-pointer ${
            subTab === "matches"
              ? "bg-white text-[#111111] border border-[#111111] shadow-[1px_1px_0px_#111111]"
              : "text-zinc-600 hover:text-[#111111]"
          }`}
        >
          <Users className="h-4 w-4 text-[#FF3B7F]" />
          Matches
          {matches.length > 0 && (
            <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF3B7F] px-1.5 text-[11px] font-extrabold text-white border border-[#111111]">
              {matches.length}
            </span>
          )}
        </button>
      </div>

      {subTab === "browse" ? (
        <div className="relative flex-1 min-h-0 flex w-full flex-col items-center">
          {/* Subtle floating swipe feedback pill */}
          {feedbackBanner && (
            <div className="pointer-events-none absolute top-2 z-20 flex justify-center">
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 rounded-full border border-[#111111] px-3.5 py-1 text-xs font-bold shadow-[2px_2px_0px_#111111] ${
                  feedbackBanner.direction === "like"
                    ? "bg-[#FF3B7F] text-white"
                    : "bg-[#EAE2FF] text-[#111111]"
                }`}
              >
                {feedbackBanner.direction === "like"
                  ? `Liked ${feedbackBanner.name}`
                  : `Passed on ${feedbackBanner.name}`}
              </span>
            </div>
          )}

          {swipeError && (
            <div
              role="alert"
              className="mb-3 w-full rounded-xl border-2 border-[#111111] bg-[#FFE4EE] px-4 py-2 text-center text-xs font-bold text-[#111111]"
            >
              {swipeError}
            </div>
          )}

          {isFeedLoading ? (
            <div
              aria-label="Loading profiles"
              className="w-full rounded-2xl border-2 border-[#111111]/20 bg-white overflow-hidden animate-pulse"
            >
              <div className="h-[320px] sm:h-[345px] w-full bg-[#EAE2FF]/60" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-zinc-200" />
                <div className="h-3 w-1/2 rounded bg-zinc-100" />
              </div>
            </div>
          ) : feedError ? (
            <div className="w-full rounded-2xl border-2 border-[#111111] bg-white p-6 text-center shadow-[3px_3px_0px_#111111]">
              <p className="text-sm font-semibold text-[#111111]">{feedError}</p>
              <button
                type="button"
                onClick={() => void loadFeed()}
                className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-[#111111] bg-[#FF3B7F] px-5 py-2 text-xs font-bold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try again
              </button>
            </div>
          ) : currentProfile ? (
            <>
              {/* Single active profile card filling available space */}
              <div className="relative flex-1 min-h-0 flex w-full flex-col">
                <SwipeCard
                  key={currentProfile.id}
                  profile={currentProfile}
                  positionLabel={`${safeIndex + 1} / ${profiles.length}`}
                  canGoPrev={canGoPrev}
                  canGoNext={canGoNext}
                  disabled={isSubmitting}
                  exitingDirection={exitingDirection}
                  onSwipe={(dir) => void handleSwipe(dir)}
                  onPrev={handlePrev}
                  onNext={handleNext}
                />
              </div>

              {/* Action buttons pinned just above Home/Discover bottom nav */}
              <div className="shrink-0 pt-3 pb-1 flex items-center justify-center gap-4 sm:gap-6">
                <button
                  type="button"
                  aria-label="Previous profile"
                  title="Previous profile (Down)"
                  disabled={isSubmitting || !canGoPrev}
                  onClick={handlePrev}
                  className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#111111] bg-[#FFF3D6] text-[#111111] shadow-[2px_2px_0px_#111111] transition hover:brightness-95 active:translate-y-[1px] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                >
                  <ChevronDown className="h-5 w-5 stroke-[2.5]" />
                </button>

                <button
                  type="button"
                  aria-label="Pass"
                  title="Pass (Left)"
                  disabled={isSubmitting}
                  onClick={() => void handleSwipe("pass")}
                  className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#111111] bg-white text-[#111111] shadow-[3px_3px_0px_#111111] transition hover:bg-[#EAE2FF] active:translate-y-[1px] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  <X className="h-6 w-6 stroke-[2.5]" />
                </button>

                <button
                  type="button"
                  aria-label="Like"
                  title="Like (Right)"
                  disabled={isSubmitting}
                  onClick={() => void handleSwipe("like")}
                  className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#111111] bg-[#FF3B7F] text-white shadow-[3px_3px_0px_#111111] transition hover:brightness-105 active:translate-y-[1px] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  <Heart className="h-6 w-6 fill-white" />
                </button>

                <button
                  type="button"
                  aria-label="Next profile"
                  title="Next profile (Up)"
                  disabled={isSubmitting || !canGoNext}
                  onClick={handleNext}
                  className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#111111] bg-[#EAE2FF] text-[#111111] shadow-[2px_2px_0px_#111111] transition hover:brightness-95 active:translate-y-[1px] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                >
                  <ChevronUp className="h-5 w-5 stroke-[2.5]" />
                </button>
              </div>
            </>
          ) : (
            /* Empty feed state */
            <div
              data-testid="feed-empty-state"
              className="w-full rounded-2xl border-2 border-[#111111] bg-white p-7 text-center shadow-[4px_4px_0px_#111111]"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#111111] bg-[#EAE2FF] text-[#FF3B7F]">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-extrabold text-[#111111]">
                You&apos;re all caught up!
              </h2>
              <p className="mt-1.5 text-xs font-medium text-zinc-600 leading-relaxed">
                You&apos;ve discovered everyone available for now. Check back
                later or view your mutual matches.
              </p>
              {matches.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSubTab("matches")}
                  className="mt-5 rounded-full border-2 border-[#111111] bg-[#FF3B7F] px-5 py-2.5 text-xs font-bold text-[#111111] shadow-[2px_2px_0px_#111111] transition hover:brightness-105 cursor-pointer"
                >
                  View Matches ({matches.length})
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <MatchesView
          matches={matches}
          isLoading={isMatchesLoading}
          error={matchesError}
          onRetry={() => void loadMatches()}
          onBackToDiscover={() => setSubTab("browse")}
        />
      )}

      {activeMatchModal && (
        <MatchModal
          match={activeMatchModal}
          onContinue={() => setActiveMatchModal(null)}
          onViewMatches={() => {
            setActiveMatchModal(null);
            setSubTab("matches");
            void loadMatches();
          }}
        />
      )}
    </section>
  );
}
