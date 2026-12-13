
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;

    if (!supabaseUrl || !supabaseKey || !supabaseSecret || !paystackSecret) {
      return NextResponse.json(
        { error: "Payment configuration is incomplete." },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.replace(/^Bearer\s+/i, "");

    if (!accessToken) {
      return NextResponse.json(
        { error: "Please sign in before making payment." },
        { status: 401 }
      );
    }

    const userClient = createClient(supabaseUrl, supabaseKey);

    const { data: authData, error: authError } =
      await userClient.auth.getUser(accessToken);

    if (authError || !authData.user || !authData.user.email) {
      return NextResponse.json(
        { error: "Your session is invalid. Please sign in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const planId = body.planId;

    if (typeof planId !== "string") {
      return NextResponse.json(
        { error: "A valid subscription plan is required." },
        { status: 400 }
      );
    }

    const { data: plan, error: planError } = await userClient
      .from("subscription_plans")
      .select("id, plan_name, duration_days, price_kobo")
      .eq("id", planId)
      .eq("is_active", true)
      .single();

    if (
      planError ||
      !plan ||
      !Number.isInteger(plan.price_kobo) ||
      plan.price_kobo <= 0
    ) {
      return NextResponse.json(
        { error: "The selected plan is unavailable." },
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;

    const paystackResponse = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: authData.user.email,
          amount: plan.price_kobo,
          currency: "NGN",
          callback_url: `${origin}/api/payments/verify`,
          metadata: {
            user_id: authData.user.id,
            plan_id: plan.id,
            plan_name: plan.plan_name,
            duration_days: plan.duration_days,
          },
        }),
      }
    );

    const paymentData = await paystackResponse.json();

    if (
      !paystackResponse.ok ||
      !paymentData.status ||
      !paymentData.data?.reference ||
      !paymentData.data?.authorization_url
    ) {
      return NextResponse.json(
        { error: paymentData.message || "Could not start payment." },
        { status: 502 }
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseSecret, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { error: saveError } = await adminClient
      .from("payments")
      .insert({
        user_id: authData.user.id,
        plan_id: plan.id,
        paystack_reference: paymentData.data.reference,
        amount_kobo: plan.price_kobo,
        currency: "NGN",
        status: "pending",
      });

    if (saveError) {
      console.error("Payment record could not be saved:", saveError);

      return NextResponse.json(
        {
          error:
            "Payment started, but its record could not be saved. Please contact support before retrying.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      authorization_url: paymentData.data.authorization_url,
      reference: paymentData.data.reference,
    });
  } catch (error) {
    console.error("Payment initialization error:", error);

    return NextResponse.json(
      { error: "An unexpected payment error occurred." },
      { status: 500 }
    );
  }
}
