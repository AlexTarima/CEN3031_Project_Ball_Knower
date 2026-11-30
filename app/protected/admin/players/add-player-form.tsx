"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addPlayer } from "./actions";

export function AddPlayerForm() {
  const [open, setOpen] = useState(false);
  const [includeStats, setIncludeStats] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  if (submitting) return;

  const form = e.currentTarget;
  const formData = new FormData(form);

  setSubmitting(true);
  setMessage("");
  setError("");

  try {
    const result = await addPlayer(formData);

    if (!result.success) {
      setError(result.message);
      return;
    }

    setMessage(result.message);
    form.reset();
    setIncludeStats(false);
  } catch {
    setError("Could not add player.");
  } finally {
    setSubmitting(false);
  }
}

  return (
    <div className="space-y-4">
      <Button onClick={() => setOpen(!open)}>
        {open ? "Cancel" : "+ Add Player"}
      </Button>

      {open && (
        <form
          className="rounded-xl border p-5 space-y-5"
          onSubmit={handleSubmit}
        >
          <h2 className="text-xl font-semibold">
            Add New Player
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {basicFields.map((field) => (
              <label key={field.name} className="space-y-1">
                <span className="text-sm font-medium">
                  {field.label}{field.required ? " *" : ""}
                </span>

                <Input
                  name={field.name}
                  type={field.type ?? "text"}
                  required={field.required}
                />
              </label>
            ))}

            <label className="space-y-1">
              <span className="text-sm font-medium">
                Handedness
              </span>

              <select
                name="handedness"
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
                Include prediction statistics
              </span>
            </label>

            <p className="mt-2 text-sm text-muted-foreground">
              Players without prediction statistics will still
              be available in Player Search.
            </p>
          </div>

          {includeStats && (
            <div className="space-y-4">
              <h3 className="font-semibold">
                Prediction Statistics
              </h3>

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
                      required
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

            <Button type="submit" disabled={submitting}>
            {submitting ? "Adding Player..." : "Add Player"}
            </Button>

            {message && (
            <p className="text-sm text-green-600">
                {message}
            </p>
            )}

            {error && (
            <p className="text-sm text-red-600">
                {error}
            </p>
            )}
        </form>
      )}
    </div>
  );
}