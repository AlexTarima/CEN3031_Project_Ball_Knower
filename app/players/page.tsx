"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type PlayerStats = {
  season: number;
  surface: string;
  matches_played: number | null;
  wins: number | null;
  losses: number | null;
  aces: number | null;
  double_faults: number | null;
  first_serve_pct: number | null;
  first_serve_points_won_pct: number | null;
  second_serve_points_won_pct: number | null;
  break_points_saved_pct: number | null;
  service_games_won_pct: number | null;
  return_games_won_pct: number | null;
};

type Player = {
  id: number;
  first_name: string;
  last_name: string;
  country: string | null;
  height_cm: number | null;
  handedness: string | null;
  player_stats: PlayerStats[];
};

// Combine statistics across all seasons and surfaces
function getOverallStats(rows: PlayerStats[]) {
  const seasons = [...new Set(rows.map((row) => row.season))];

  // Avoid double-counting surface-specific records
  const overallRows = seasons.flatMap((season) => {
    const seasonRows = rows.filter((row) => row.season === season);

    const all = seasonRows.find(
      (row) => row.surface.toLowerCase() === "all"
    );

    return all ? [all] : seasonRows;
  });

  if (overallRows.length === 0) {
    return null;
  }

  // Calculate total statistics
  function sum(key: keyof PlayerStats) {
    const values = overallRows
      .map((row) => row[key])
      .filter((value): value is number => typeof value === "number");

    return values.length
      ? values.reduce((total, value) => total + value, 0)
      : null;
  }

  // Calculate match-weighted average percentages
  function average(key: keyof PlayerStats) {
    let total = 0;
    let matches = 0;

    for (const row of overallRows) {
      const value = row[key];
      const weight = row.matches_played ?? 0;

      if (typeof value === "number" && weight > 0) {
        total += value * weight;
        matches += weight;
      }
    }

    return matches > 0 ? total / matches : null;
  }

  return {
    matches_played: sum("matches_played"),
    wins: sum("wins"),
    losses: sum("losses"),
    aces: sum("aces"),
    double_faults: sum("double_faults"),
    first_serve_pct: average("first_serve_pct"),
    first_serve_points_won_pct: average("first_serve_points_won_pct"),
    second_serve_points_won_pct: average("second_serve_points_won_pct"),
    break_points_saved_pct: average("break_points_saved_pct"),
    service_games_won_pct: average("service_games_won_pct"),
    return_games_won_pct: average("return_games_won_pct"),
  };
}

// Display a percentage with a horizontal bar
function StatBar({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span>{label}</span>

        <span className="font-semibold">
          {value == null ? "N/A" : `${value.toFixed(1)}%`}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-blue-600"
          style={{
            width: `${Math.max(0, Math.min(100, value ?? 0))}%`
          }}
        />
      </div>
    </div>
  );
}

// Expandable player card
function PlayerCard({ player }: { player: Player }) {
  const stats = getOverallStats(player.player_stats ?? []);

  const winRate =
    stats && stats.matches_played && stats.wins != null
      ? (stats.wins / stats.matches_played) * 100
      : null;

  return (
    <details className="group rounded-xl border">

      {/* Collapsed player name */}
      <summary className="flex cursor-pointer list-none items-center
                          justify-between p-4 hover:bg-muted/50
                          [&::-webkit-details-marker]:hidden">

        <h2 className="text-lg font-semibold">
          {player.first_name} {player.last_name}
        </h2>

        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="transition-transform group-open:rotate-90"
        >
          <path
            d="m9 18 6-6-6-6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>

      {/* Expanded statistics */}
      <div className="space-y-5 border-t p-5">

        {/* Player profile */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-sm text-muted-foreground">
              Country
            </p>
            <p className="font-semibold">
              {player.country ?? "N/A"}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Height
            </p>
            <p className="font-semibold">
              {player.height_cm
                ? `${player.height_cm} cm`
                : "N/A"}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">
              Handedness
            </p>
            <p className="font-semibold">
              {player.handedness ?? "N/A"}
            </p>
          </div>
        </div>

        {stats ? (
          <>
            {/* Overall match performance */}
            <div className="space-y-3 border-t pt-4">
              <h3 className="font-semibold">
                Overall Match Performance
              </h3>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Matches
                  </p>
                  <p className="text-2xl font-bold">
                    {stats.matches_played ?? "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">
                    Wins
                  </p>
                  <p className="text-2xl font-bold text-green-600">
                    {stats.wins ?? "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">
                    Losses
                  </p>
                  <p className="text-2xl font-bold text-red-600">
                    {stats.losses ?? "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">
                    Win Rate
                  </p>
                  <p className="text-2xl font-bold">
                    {winRate == null
                      ? "N/A"
                      : `${winRate.toFixed(1)}%`}
                  </p>
                </div>
              </div>

              {winRate != null && (
                <div className="flex h-3 overflow-hidden rounded-full">
                  <div
                    className="bg-green-600"
                    style={{ width: `${winRate}%` }}
                  />

                  <div
                    className="bg-red-600"
                    style={{ width: `${100 - winRate}%` }}
                  />
                </div>
              )}
            </div>

            {/* Serve and return statistics */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="font-semibold">
                Serve & Return Statistics
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Aces
                  </p>
                  <p className="text-xl font-bold">
                    {stats.aces ?? "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">
                    Double Faults
                  </p>
                  <p className="text-xl font-bold">
                    {stats.double_faults ?? "N/A"}
                  </p>
                </div>
              </div>

              <StatBar
                label="First Serve Percentage"
                value={stats.first_serve_pct}
              />

              <StatBar
                label="First Serve Points Won"
                value={stats.first_serve_points_won_pct}
              />

              <StatBar
                label="Second Serve Points Won"
                value={stats.second_serve_points_won_pct}
              />

              <StatBar
                label="Break Points Saved"
                value={stats.break_points_saved_pct}
              />

              <StatBar
                label="Service Games Won"
                value={stats.service_games_won_pct}
              />

              <StatBar
                label="Return Games Won"
                value={stats.return_games_won_pct}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Overall statistics based on available historical data.
              Percentage statistics are estimated using match-weighted averages.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Statistics are unavailable for this player.
          </p>
        )}
      </div>
    </details>
  );
}

export default function PlayersPage() {
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPlayers([]);
    setError("");
    setLoading(false);

    if (query.trim().length < 2) {
      return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      setLoading(true);

      try {
        const response = await fetch(
          `/api/players/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to search players");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setPlayers(data.players);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Failed to search players");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [query]);

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <Link href="/" className="text-sm text-blue-600 hover:underline">
        ← Back to Ball Knowers
      </Link>

      <h1 className="mt-4 text-3xl font-bold">
        Player Search
      </h1>

      <input
        type="text"
        placeholder="Search for a player..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mt-6 w-full max-w-md rounded-lg
                   border px-4 py-3 bg-background"
      />

      <p className="mt-3 text-sm text-muted-foreground">
        Click on a player to view their statistics.
      </p>

      {loading && (
        <p className="mt-4 text-muted-foreground">
          Searching...
        </p>
      )}

      {error && (
        <p className="mt-4 text-red-500">{error}</p>
      )}

      <div className="mt-6 space-y-3">
        {players.map((player) => (
          <PlayerCard key={player.id} player={player} />
        ))}
      </div>

      {!loading && !error &&
        query.trim().length >= 2 &&
        players.length === 0 && (
          <p className="mt-4 text-muted-foreground">
            No players found.
          </p>
      )}
    </main>
  );
}