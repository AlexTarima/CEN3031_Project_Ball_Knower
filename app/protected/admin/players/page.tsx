import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/get-auth";
import { AddPlayerForm } from "./add-player-form";
import { PlayerList } from "./player-list";

async function ManagePlayersContent() {
  await requireAdmin();

  return (
    <div className="flex flex-col gap-4 w-full">
      <Link
        href="/protected/admin"
        className="text-sm text-blue-600 hover:underline"
      >
        ← Back to Manage Users
      </Link>

      <h1 className="font-bold text-2xl">Manage Players</h1>

      <AddPlayerForm />

      <PlayerList />
    </div>
  );
}

export default function ManagePlayersPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">
          Checking access...
        </p>
      }
    >
      <ManagePlayersContent />
    </Suspense>
  );
}