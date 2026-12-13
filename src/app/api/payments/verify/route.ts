
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;

    if (!supabaseUrl || !supabaseSecret || !paystackSecret) {
      return NextResponse.redirect(
        `${origin}/upgrade?payment=configuration_error`
      );
    }

    const requestUrl = new URL(request.url);
    const reference = requestUrl.searchParams.get("reference");

    if (!reference || reference.length > 100) {
      return NextResponse.redirect(
        `${origin}/upgrade?payment=invalid_reference`
      );
    }

    const supabase = createClient(supabaseUrl, supabaseSecret, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Find the original payment record.
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("id, user_id, plan_id, amount_kobo, currency, status")
      .eq("paystack_reference", reference)
      .maybeSingle();

    if (paymentError || !payment) {
      return NextResponse.redirect(
        `${origin}/upgrade?payment=not_found`
      );
    }

    // Prevent duplicate membership activation.
    if (payment.status === "success") {
      return NextResponse.redirect(
        `${origin}/upgrade?payment=success`
      );
    }

    if (payment.status !== "pending") {
      return NextResponse.redirect(
        `${origin}/upgrade?payment=not_pending`
      );
    }

    // Verify the transaction directly with Paystack.
    const paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const verification = await paystackResponse.json();
    const transaction = verification.data;

    if (
      !paystackResponse.ok ||
      !verification.status ||
      transaction?.status !== "success" ||
      transaction?.reference !== reference
    ) {
      return NextResponse.redirect(
        `${origin}/upgrade?payment=failed`
      );
    }

    // Check the amount and currency against our database.
    if (
      transaction.amount !== payment.amount_kobo ||
      transaction.currency !== payment.currency
    ) {
      console.error("Payment amount or currency mismatch:", reference);

      return NextResponse.redirect(
        `${origin}/upgrade?payment=amount_mismatch`
      );
    }

    // Confirm the transaction metadata belongs to this payment.
    if (
      transaction.metadata?.user_id !== payment.user_id ||
      transaction.metadata?.plan_id !== payment.plan_id
    ) {
      console.error("Payment metadata mismatch:", reference);

      return NextResponse.redirect(
        `${origin}/upgrade?payment=metadata_mismatch`
      );
    }

    // Activate Premium through the secure database function.
    const { data: activation, error: activationError } =
      await supabase.rpc("activate_paid_membership", {
        p_reference: reference,
        p_amount_kobo: payment.amount_kobo,
      });

    if (activationError || !activation?.success) {
      console.error("Membership activation failed:", activationError);

      return NextResponse.redirect(
        `${origin}/upgrade?payment=activation_error`
      );
    }

    return NextResponse.redirect(
      `${origin}/upgrade?payment=success`
    );
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.redirect(
      `${origin}/upgrade?payment=verification_error`
    );
  }
  }
