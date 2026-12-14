
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // 1. Get the user's access token.
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in again." },
        { status: 401 }
      );
    }

    // 2. Check server environment variables.
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SECRET_KEY;

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return NextResponse.json(
        {
          error:
            "Supabase server configuration is incomplete. Check Vercel environment variables.",
        },
        { status: 500 }
      );
    }

    // 3. Verify the user's login token.
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const {
      data: authData,
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Your login session is invalid or expired. Sign in again." },
        { status: 401 }
      );
    }

    // 4. Verify administrator status securely on the server.
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Admin profile lookup failed:", profileError);

      return NextResponse.json(
        { error: "Administrator profile lookup failed." },
        { status: 500 }
      );
    }

    if (!profile || String(profile.role).toLowerCase() !== "admin") {
      return NextResponse.json(
        { error: "Your account does not have administrator privileges." },
        { status: 403 }
      );
    }

    // 5. Check the OpenAI API key.
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!openaiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is missing from Vercel environment variables." },
        { status: 500 }
      );
    }

    // 6. Test OpenAI authentication.
    const openaiResponse = await fetch(
      "https://api.openai.com/v1/models",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
        },
        cache: "no-store",
      }
    );

    if (!openaiResponse.ok) {
      console.error("OpenAI API returned status:", openaiResponse.status);

      return NextResponse.json(
        {
          error: "OpenAI rejected the API key. Check the API key and API account access.",
          openaiStatus: openaiResponse.status,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      connected: true,
      provider: "openai",
      message: "OpenAI API authentication successful.",
    });
  } catch (error) {
    console.error("OpenAI connection check failed:", error);

    return NextResponse.json(
      { error: "Unexpected server error while checking OpenAI connection." },
      { status: 500 }
    );
  }
}
