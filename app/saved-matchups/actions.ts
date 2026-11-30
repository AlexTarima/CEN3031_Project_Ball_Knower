"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function deleteMatchup(matchupId: number) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: "You must be logged in.",
    };
  }

  if (!Number.isSafeInteger(matchupId) || matchupId <= 0) {
    return {
      success: false,
      message: "Invalid matchup ID.",
    };
  }

  const { data, error } = await supabase
    .from("predictions")
    .delete()
    .eq("id", matchupId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Delete matchup failed:", error);

    return {
      success: false,
      message: "Could not delete matchup.",
    };
  }

  revalidatePath("/saved-matchups");

  return {
    success: true,
    message: "Matchup deleted successfully.",
  };
}