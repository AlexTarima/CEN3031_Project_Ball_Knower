"use server";

import { requireAdmin } from "@/lib/auth/get-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

async function savePlayer(formData: FormData, playerId?: number) {
  await requireAdmin();

  const admin = createAdminClient();

  // Read text fields
  function text(name: string) {
    return String(formData.get(name) ?? "").trim();
  }

  // Read optional numerical fields
  function number(name: string) {
    const value = text(name);
    return value === "" ? null : Number(value);
  }

  const player = {
    atp_id: text("atp_id"),
    first_name: text("first_name"),
    last_name: text("last_name"),
    country: text("country") || null,
    birth_date: text("birth_date") || null,
    height_cm: number("height_cm"),
    handedness: text("handedness") || null,
    current_rank: number("current_rank"),
    ranking_points: number("ranking_points"),
  };

  // Validate required fields
  if (!player.atp_id || !player.first_name || !player.last_name) {
    return {
      success: false,
      message: "ATP ID, first name and last name are required.",
    };
  }

  // Validate optional numerical fields
  for (const value of [
    player.height_cm,
    player.current_rank,
    player.ranking_points,
  ]) {
    if (value !== null &&
        (!Number.isSafeInteger(value) || value < 0)) {
      return {
        success: false,
        message: "Invalid numerical player information.",
      };
    }
  }

  // Validate handedness
  if (player.handedness &&
      !["R", "L"].includes(player.handedness)) {
    return {
      success: false,
      message: "Invalid handedness.",
    };
  }

  // Check for duplicate ATP ID
  const { data: existing, error: lookupError } = await admin
    .from("players")
    .select("id")
    .eq("atp_id", player.atp_id)
    .maybeSingle();

  if (lookupError) {
    return {
      success: false,
      message: "Could not verify ATP ID.",
    };
  }

  if (existing && existing.id !== playerId) {
    return {
      success: false,
      message: "A player with this ATP ID already exists.",
    };
  }

    // Validate optional prediction statistics
    let features = null;

    if (formData.get("includeStats") === "on") {
    const values = {
        elo_overall: number("elo_overall"),
        elo_hard: number("elo_hard"),
        elo_clay: number("elo_clay"),
        elo_grass: number("elo_grass"),
        matches_played: number("matches_played"),
        serve_points_won: number("serve_points_won"),
        serve_points_total: number("serve_points_total"),
        return_points_won: number("return_points_won"),
        return_points_total: number("return_points_total"),
    };

    for (const [key, value] of Object.entries(values)) {
        if (
        value === null ||
        !Number.isFinite(value) ||
        value < 0 ||
        (!key.startsWith("elo") && !Number.isSafeInteger(value))
        ) {
        return {
            success: false,
            message: `Invalid value for ${key}.`,
        };
        }
    }

    if (
        values.serve_points_won! > values.serve_points_total! ||
        values.return_points_won! > values.return_points_total!
    ) {
        return {
        success: false,
        message: "Points won cannot exceed total points.",
        };
    }

    if (
        values.matches_played! <= 0 ||
        values.serve_points_total! <= 0 ||
        values.return_points_total! <= 0
    ) {
        return {
        success: false,
        message: "Prediction statistics require match and point data.",
        };
    }

    features = values;
    }

    // Insert player and optional statistics together
    const { error } = playerId === undefined
        ? await admin.rpc("admin_add_player", {
            p_player: player,
            p_features: features,
          })
        : await admin.rpc("admin_update_player", {
            p_player_id: playerId,
            p_player: player,
            p_features: features,
          });

    if (error) {
        console.error("Add player failed:", error);

        return {
        success: false,
        message: error.code === "23505"
            ? "A player with this ATP ID already exists."
            : "Could not add player.",
        };
    }

    revalidatePath("/protected/admin/players");

    return {
      success: true,
      message: playerId === undefined
        ? "Player added successfully."
        : "Player updated successfully.",
    };
}

export async function getPlayer(playerId: number) {
  await requireAdmin();

  if (!Number.isSafeInteger(playerId) || playerId <= 0) {
    return {
      success: false,
      message: "Invalid player ID.",
    };
  }

  const admin = createAdminClient();

  // Retrieve basic player information
  const { data: player, error: playerError } = await admin
    .from("players")
    .select("*")
    .eq("id", playerId)
    .single();

  if (playerError || !player) {
    return {
      success: false,
      message: "Could not retrieve player.",
    };
  }

  // Retrieve existing prediction statistics
  const { data: features, error: featuresError } = await admin
    .from("player_model_features")
    .select("*")
    .eq("player_id", playerId)
    .maybeSingle();

  if (featuresError) {
    return {
      success: false,
      message: "Could not retrieve prediction statistics.",
    };
  }

  return {
    success: true,
    player,
    features,
  };
}

export async function addPlayer(formData: FormData) {
  return savePlayer(formData);
}

export async function updatePlayer(
  playerId: number,
  formData: FormData
) {
  if (!Number.isSafeInteger(playerId) || playerId <= 0) {
    return {
      success: false,
      message: "Invalid player ID.",
    };
  }

  return savePlayer(formData, playerId);
}

export async function deletePlayer(playerId: number) {
  await requireAdmin();

  if (!Number.isSafeInteger(playerId) || playerId <= 0) {
    return {
      success: false,
      message: "Invalid player ID.",
    };
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("players")
    .delete()
    .eq("id", playerId)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Delete player failed:", error);

    return {
      success: false,
      message: error.code === "23503"
        ? "Cannot delete a player referenced by existing records."
        : "Could not delete player.",
    };
  }

  if (!data) {
    return {
      success: false,
      message: "Player not found.",
    };
  }

  revalidatePath("/protected/admin/players");

  return {
    success: true,
    message: "Player deleted successfully.",
  };
}