"use client";

import { useState } from "react";
import { deleteMatchup } from "./actions";

export function DeleteButton({ matchupId }: { matchupId: number }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (deleting) return;

    if (!window.confirm("Delete this saved matchup?")) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const result = await deleteMatchup(matchupId);

      if (!result.success) {
        setError(result.message);
      }
    } catch {
      setError("Could not delete matchup.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="rounded-md border border-red-600 px-3 py-1
                   text-sm text-red-600 hover:bg-red-600
                   hover:text-white disabled:opacity-50
                   transition-colors"
      >
        {deleting ? "Deleting..." : "Delete"}
      </button>

      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}