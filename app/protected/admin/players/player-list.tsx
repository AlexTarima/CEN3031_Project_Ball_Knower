"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlayer, deletePlayer } from "./actions";
import { EditPlayerForm } from "./edit-player-form";

type Player = {
  id: number;
  first_name: string;
  last_name: string;
};

export function PlayerList() {
  const [query, setQuery] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");
  const [editData, setEditData] = useState<{
    player: Record<string, string | number | null>;
    features: Record<string, string | number | null> | null;
  } | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [message, setMessage] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    setPlayers([]);
    setError("");
    setLoading(false);

    if (query.trim().length < 2) return;

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      setLoading(true);

      try {
        const response = await fetch(
          `/api/players/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Could not search players.");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setPlayers(data.players);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Could not search players.");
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
  }, [query, refreshKey]);

  async function handleEdit(playerId: number) {
        setEditingId(playerId);
        setEditLoading(true);
        setEditError("");
        setEditData(null);
        setMessage("");

    try {
        const result = await getPlayer(playerId);

        if (!result.success || !result.player) {
            setEditError(result.message ?? "Could not retrieve player.");
            return;
        }

        setEditData({
            player: result.player,
            features: result.features ?? null,
        });
    } catch {
        setEditError("Could not retrieve player.");
    } finally {
        setEditLoading(false);
    }
  }

  async function handleDelete(player: Player) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
        `Are you sure you want to delete ${player.first_name} ${player.last_name}?`
    );

    if (!confirmed) return;

    setDeletingId(player.id);
    setError("");
    setMessage("");

    try {
        const result = await deletePlayer(player.id);

        if (!result.success) {
        setError(result.message);
        return;
        }

        setPlayers((previous) =>
        previous.filter((p) => p.id !== player.id)
        );

        if (editingId === player.id) {
        setEditingId(null);
        setEditData(null);
        }

        setMessage(result.message);
    } catch {
        setError("Could not delete player.");
    } finally {
        setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4 border-t pt-5">
      <h2 className="text-xl font-semibold">
        Existing Players
      </h2>

      <Input
        placeholder="Search for a player..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-md"
      />

      {loading && (
        <p className="text-sm text-muted-foreground">
          Searching...
        </p>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      {editError && (
        <p className="text-sm text-red-600">
            {editError}
        </p>
    )}

    {message && (
      <p className="text-sm text-green-600">{message}</p>
    )}

    {players.map((player) => (
      <div
        key={player.id}
        className="space-y-4 rounded-lg border p-4"
      >
        <div className="flex items-center justify-between gap-3">
        <span className="font-medium">
            {player.first_name} {player.last_name}
        </span>

        <div className="flex gap-2">
            <Button
            variant="outline"
            size="sm"
            disabled={editLoading}
            onClick={() => handleEdit(player.id)}
            >
            {editLoading && editingId === player.id
                ? "Loading..."
                : "Edit"}
            </Button>

            <Button
                variant="destructive"
                size="sm"
                disabled={deletingId !== null || editingId !== null || editLoading}
                onClick={() => handleDelete(player)}
            >
                {deletingId === player.id ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </div>

        {editingId === player.id && editData && (
        <EditPlayerForm
            key={player.id}
            playerId={player.id}
            player={editData.player}
            features={editData.features}
            onCancel={() => {
            setEditingId(null);
            setEditData(null);
            }}
            onSaved={() => {
            setEditingId(null);
            setEditData(null);
            setMessage("Player updated successfully.");
            setRefreshKey((key) => key + 1);
            }}
          />
        )}
      </div>
    ))}

      {!loading && !error &&
        query.trim().length >= 2 &&
        players.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No players found.
          </p>
        )}
    </div>
  );
}