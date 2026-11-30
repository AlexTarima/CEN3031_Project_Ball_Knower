"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePlayer } from "./actions";

type FieldValues = Record<string, string | number | null>;

export function EditPlayerForm({
  playerId,
  player,
  features,
  onCancel,
  onSaved,
}: {
  playerId: number;
  player: FieldValues;
  features: FieldValues | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [includeStats, setIncludeStats] = useState(!!features);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const basicFields = [
    { name: "first_name", label: "First Name", required: true },
    { name: "last_name", label: "Last Name", required: true },
    { name: "atp_id", label: "ATP ID", required: true },
    { name: "country", label: "Country" },
    { name: "birth_date", label: "Date of Birth", type: "date" },
    { name: "height_cm", label: "Height (cm)", type: "number" },
    { name: "current_rank", label: "Current Rank", type: "number" },
    { name: "ranking_points", label: "Ranking Points", type: "number" },
  ];

  const statsFields = [
    { name: "elo_overall", label: "Overall Elo" },
    { name: "elo_hard", label: "Hard Court Elo" },
    { name: "elo_clay", label: "Clay Court Elo" },
    { name: "elo_grass", label: "Grass Court Elo" },
    { name: "matches_played", label: "Matches Played" },
    { name: "serve_points_won", label: "Serve Points Won" },
    { name: "serve_points_total", label: "Total Serve Points" },
    { name: "return_points_won", label: "Return Points Won" },
    { name: "return_points_total", label: "Total Return Points" },
  ];

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitting) return;

    const formData = new FormData(e.currentTarget);

    setSubmitting(true);
    setError("");

    try {
      const result = await updatePlayer(playerId, formData);

      if (!result.success) {
        setError(result.message);
        return;
      }

      onSaved();
    } catch {
      setError("Could not update player.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 border-t pt-5"
    >
      <h3 className="text-lg font-semibold">
        Edit Player Information
      </h3>

      <fieldset disabled={submitting} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {basicFields.map((field) => (
            <label key={field.name} className="space-y-1">
              <span className="text-sm font-medium">
                {field.label}
              </span>

              <Input
                name={field.name}
                type={field.type ?? "text"}
                required={field.required}
                defaultValue={player[field.name] ?? ""}
              />
            </label>
          ))}

          <label className="space-y-1">
            <span className="text-sm font-medium">
              Handedness
            </span>

            <select
              name="handedness"
              defaultValue={player.handedness ?? ""}
              className="w-full rounded-md border bg-background p-2"
            >
              <option value="">Unknown</option>
              <option value="R">Right</option>
              <option value="L">Left</option>
            </select>
          </label>
        </div>

        <div className="border-t pt-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="includeStats"
              checked={includeStats}
              onChange={(e) => setIncludeStats(e.target.checked)}
            />

            <span className="font-medium">
              Update prediction statistics
            </span>
          </label>
        </div>

        {includeStats && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {statsFields.map((field) => (
              <label key={field.name} className="space-y-1">
                <span className="text-sm font-medium">
                  {field.label}
                </span>

                <Input
                  name={field.name}
                  type="number"
                  min="0"
                  step={field.name.startsWith("elo") ? "any" : "1"}
                  defaultValue={features?.[field.name] ?? ""}
                  required
                />
              </label>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <Button type="submit">
            {submitting ? "Saving..." : "Save Changes"}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </fieldset>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </form>
  );
}