import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/AppShell";
import type { PublicProfile } from "@/types/profile";

const MOCK_PROFILES: PublicProfile[] = [
  {
    id: "profile_001",
    name: "Aarav",
    age: 22,
    photo: "https://randomuser.me/api/portraits/men/32.jpg",
    bio: "Coffee lover and trail runner.",
    cityOrCollege: "Hyderabad",
    interests: ["Coffee", "Cricket"],
  },
  {
    id: "profile_002",
    name: "Ananya",
    age: 21,
    photo: "https://randomuser.me/api/portraits/women/44.jpg",
    bio: "Architecture student and vinyl collector.",
    cityOrCollege: "IIT Delhi",
    interests: ["Architecture", "Vinyl"],
  },
];

describe("AppShell & Discover UI", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();

        if (url === "/feed") {
          return new Response(JSON.stringify({ profiles: MOCK_PROFILES }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }

        if (url === "/matches") {
          return new Response(JSON.stringify({ matches: [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }

        if (url === "/swipe" && init?.method === "POST") {
          const body = JSON.parse(init.body as string) as {
            profileId: string;
            direction: "like" | "pass";
          };

          if (body.profileId === "profile_001" && body.direction === "like") {
            return new Response(
              JSON.stringify({
                success: true,
                matched: true,
                match: { id: "match_001", profile: MOCK_PROFILES[0] },
              }),
              { status: 200, headers: { "Content-Type": "application/json" } }
            );
          }

          return new Response(
            JSON.stringify({
              success: true,
              matched: false,
              message: "Swipe recorded successfully.",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }

        return new Response("Not Found", { status: 404 });
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders Home tab intentionally blank and Discover tab with one active card at a time", async () => {
    const user = userEvent.setup();
    render(<AppShell />);

    // One active profile card is shown
    await waitFor(() => {
      expect(screen.getByTestId("active-profile-card")).toBeInTheDocument();
    });
    expect(screen.getByText("Aarav")).toBeInTheDocument();
    expect(screen.queryByText("Ananya")).not.toBeInTheDocument();

    // Switch to Home tab -> must be completely blank
    const homeButtons = screen.getAllByRole("button", { name: "Home" });
    await user.click(homeButtons[0]);

    const blankHome = screen.getByTestId("home-blank-view");
    expect(blankHome).toBeEmptyDOMElement();
  });

  it("shows 'It's a match!' modal on mutual like and empty state after all profiles are swiped", async () => {
    const user = userEvent.setup();
    render(<AppShell />);

    await waitFor(() => {
      expect(screen.getByText("Aarav")).toBeInTheDocument();
    });

    // Like Aarav -> mutual match
    await user.click(screen.getByRole("button", { name: "Like" }));

    await waitFor(() => {
      expect(screen.getByTestId("match-modal")).toBeInTheDocument();
    });
    expect(screen.getByText("It's a match!")).toBeInTheDocument();

    // Keep Discovering -> moves to Ananya
    await user.click(screen.getByRole("button", { name: "Keep Discovering" }));

    await waitFor(() => {
      expect(screen.getByText("Ananya")).toBeInTheDocument();
    });

    // Pass Ananya -> empty state
    await user.click(screen.getByRole("button", { name: "Pass" }));

    await waitFor(() => {
      expect(screen.getByTestId("feed-empty-state")).toBeInTheDocument();
    });
    expect(screen.getByText("You're all caught up!")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Like" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pass" })).not.toBeInTheDocument();
  });

  it("navigates to next and previous unswiped profiles using Next/Previous controls", async () => {
    const user = userEvent.setup();
    render(<AppShell />);

    await waitFor(() => {
      expect(screen.getByText("Aarav")).toBeInTheDocument();
    });

    // Go Up/Next -> Ananya
    await user.click(screen.getByRole("button", { name: "Next profile" }));
    expect(screen.getByText("Ananya")).toBeInTheDocument();

    // Go Down/Previous -> Aarav
    await user.click(screen.getByRole("button", { name: "Previous profile" }));
    expect(screen.getByText("Aarav")).toBeInTheDocument();
  });
});
