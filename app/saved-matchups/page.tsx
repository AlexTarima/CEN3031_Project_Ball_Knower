import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "./delete-button";

export const instant = false;

type PlayerName = {
    first_name: string;
    last_name: string;
};

function getPlayerName(player: PlayerName | PlayerName[] | null) {
    const p = Array.isArray(player) ? player[0] : player;

    return p
        ? `${p.first_name} ${p.last_name}`
        : "Unknown Player";
}

export default async function SavedMatchupsPage() {
    const supabase = await createClient();

    // Verify user authentication
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/auth/login");
    }

    // Retrieve saved matchups belonging to the user
    const { data: matchups, error } = await supabase
        .from("predictions")
        .select(`
            id,
            created_at,
            surface,
            player1_probability,
            player2_probability,
            prediction_snapshot,
            player1:players!predictions_player1_id_fkey(
                first_name,
                last_name
            ),
            player2:players!predictions_player2_id_fkey(
                first_name,
                last_name
            )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    return (
        <main className="mx-auto max-w-5xl px-5 py-10">
            <Link href="/" className="text-sm text-blue-600 hover:underline">
                ← Back to Ball Knowers
            </Link>

            <h1 className="mt-4 text-3xl font-bold">
                Saved Matchups
            </h1>

            <p className="mt-2 text-muted-foreground">
                Revisit your previously saved match predictions.
            </p>

            {error ? (
                <p className="mt-6 text-red-600">
                    Could not load saved matchups.
                </p>
            ) : !matchups?.length ? (
                <p className="mt-6 text-muted-foreground">
                    You haven't saved any matchups yet.
                </p>
            ) : (
                <div className="mt-6 space-y-4">
                    {matchups.map((matchup) => {
                        const probabilityA = Number(matchup.player1_probability);
                        const probabilityB = Number(matchup.player2_probability);
                        const result = matchup.prediction_snapshot;

                        return (
                            <div
                                key={matchup.id}
                                className="rounded-xl border p-5 space-y-4"
                            >
                                <div className="flex justify-between text-sm text-muted-foreground">
                                    <span>
                                        {matchup.surface === "All"
                                            ? "All surfaces"
                                            : `${matchup.surface ?? "Unknown"} court`}
                                    </span>

                                    <span>
                                        {new Date(matchup.created_at).toLocaleDateString("en-US")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <h2 className="font-semibold text-blue-600">
                                            {getPlayerName(matchup.player1)}
                                        </h2>

                                        <p className="text-2xl font-bold text-blue-600">
                                            {probabilityA.toFixed(1)}%
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <h2 className="font-semibold text-violet-600">
                                            {getPlayerName(matchup.player2)}
                                        </h2>

                                        <p className="text-2xl font-bold text-violet-600">
                                            {probabilityB.toFixed(1)}%
                                        </p>
                                    </div>
                                </div>

                                <div className="flex h-3 overflow-hidden rounded-full">
                                    <div
                                        className="bg-blue-600"
                                        style={{ width: `${probabilityA}%` }}
                                    />

                                    <div
                                        className="bg-violet-600"
                                        style={{ width: `${probabilityB}%` }}
                                    />
                                </div>

                                <div className="relative border-t pt-3">
                                  <details>
                                    <summary className="cursor-pointer text-sm font-semibold text-blue-600 py-1 pr-24">
                                        Show Details
                                    </summary>

                                    <div className="mt-4 space-y-4">
                                        {result ? (
                                            <div className="space-y-4">
                                                <h3 className="text-lg font-semibold">
                                                    Full Comparison
                                                </h3>

                                                <div className="grid grid-cols-3 gap-3 text-sm">
                                                    <span className="font-semibold text-blue-600">
                                                        {getPlayerName(matchup.player1)}
                                                    </span>

                                                    <span className="text-center text-muted-foreground">
                                                        Statistic
                                                    </span>

                                                    <span className="text-right font-semibold text-violet-600">
                                                        {getPlayerName(matchup.player2)}
                                                    </span>

                                                    {[
                                                        [
                                                            result.fairOddsA.toFixed(2),
                                                            "Fair Odds",
                                                            result.fairOddsB.toFixed(2),
                                                        ],
                                                        [
                                                            result.playerAStats.effectiveElo.toFixed(1),
                                                            "Effective Elo",
                                                            result.playerBStats.effectiveElo.toFixed(1),
                                                        ],
                                                        [
                                                            result.playerAStats.overallElo.toFixed(1),
                                                            "Overall Elo",
                                                            result.playerBStats.overallElo.toFixed(1),
                                                        ],
                                                        [
                                                            result.playerAStats.matchesPlayed,
                                                            "Matches Played",
                                                            result.playerBStats.matchesPlayed,
                                                        ],
                                                        [
                                                            result.playerAStats.headToHeadWins,
                                                            "Head-to-Head Wins",
                                                            result.playerBStats.headToHeadWins,
                                                        ],
                                                        [
                                                            `${result.playerAStats.servePointsWonPercent.toFixed(1)}%`,
                                                            "Serve Points Won",
                                                            `${result.playerBStats.servePointsWonPercent.toFixed(1)}%`,
                                                        ],
                                                        [
                                                            `${result.playerAStats.returnPointsWonPercent.toFixed(1)}%`,
                                                            "Return Points Won",
                                                            `${result.playerBStats.returnPointsWonPercent.toFixed(1)}%`,
                                                        ],
                                                    ].map(([a, label, b]) => (
                                                        <div key={label} className="contents">
                                                            <span>{a}</span>
                                                            <span className="text-center text-muted-foreground">
                                                                {label}
                                                            </span>
                                                            <span className="text-right">{b}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>                                        ) : (
                                            <p className="text-muted-foreground">
                                                Detailed prediction data is unavailable.
                                            </p>
                                        )}
                                    </div>
                                </details>

                                <div className="absolute right-0 top-3">
                                  <DeleteButton matchupId={matchup.id} />
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            )}
        </main>
    );
}