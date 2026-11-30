import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
    const supabase = await createClient();

    // Check if the user is logged in
    const { data: { user }, error: authError } =
        await supabase.auth.getUser();

    if (authError || !user) {
        return Response.json(
            { error: "You must log in to save a matchup." },
            { status: 401 }
        );
    }

    // Retrieve the generated prediction
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
        return Response.json(
            { error: "Invalid request." },
            { status: 400 }
        );
    }

    const { playerAId, playerBId, surface, result } = body;

    // Validate the matchup
    if (
        !Number.isSafeInteger(playerAId) ||
        !Number.isSafeInteger(playerBId) ||
        playerAId <= 0 ||
        playerBId <= 0 ||
        playerAId === playerBId ||
        !["All", "Hard", "Clay", "Grass"].includes(surface) ||
        !result ||
        !Number.isFinite(result.probabilityA) ||
        !Number.isFinite(result.probabilityB) ||
        result.probabilityA <= 0 ||
        result.probabilityA >= 1 ||
        result.probabilityB <= 0 ||
        result.probabilityB >= 1 ||
        Math.abs(result.probabilityA + result.probabilityB - 1) > 0.000001 ||
        !result.playerAStats ||
        !result.playerBStats ||
        !result.breakdown
    ) {
        return Response.json(
            { error: "Invalid prediction data." },
            { status: 400 }
        );
    }

    const probabilityA = Number(
        (result.probabilityA * 100).toFixed(4)
    );

    const probabilityB = Number(
        (100 - probabilityA).toFixed(4)
    )

    // Save the original prediction
    const { error: saveError } = await supabase
        .from("predictions")
        .insert({
            user_id: user.id,
            player1_id: playerAId,
            player2_id: playerBId,
            surface: surface,
            player1_probability: probabilityA,
            player2_probability: probabilityB,
            prediction_snapshot: result,
        });

    if (saveError) {
        console.error("Save matchup failed:", saveError);

        return Response.json(
            { error: "Could not save matchup." },
            { status: 500 }
        );
    }

    return Response.json(
        { message: "Matchup saved successfully." },
        { status: 201 }
    );
}