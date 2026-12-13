
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Plan = {
  id: string;
  plan_name: string;
  duration_days: number;
  price_kobo: number;
  is_active: boolean;
};

export default function UpgradePage() {
  const router = useRouter();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [membership, setMembership] = useState("free");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);

  useEffect(() => {
    async function loadPage() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("membership_tier, membership_status, premium_expires_at")
        .eq("id", user.id)
        .single();

      if (profile) {
        setMembership(profile.membership_tier || "free");
      }

      const { data, error } = await supabase
        .from("subscription_plans")
        .select("*")
        .eq("is_active", true)
        .order("duration_days", { ascending: true });

      if (error) {
        setError(error.message);
      } else {
        setPlans(data || []);
      }

      const paymentStatus = new URLSearchParams(
        window.location.search
      ).get("payment");

      if (paymentStatus === "success") {
        setMessage(
          "Payment verified. Your Premium membership has been activated."
        );
      } else if (paymentStatus && paymentStatus !== "success") {
        setError(
          "We could not confirm your payment. If money was deducted, please contact support before trying again."
        );
      }

      setLoading(false);
    }

    loadPage();
  }, [router]);

  function choosePlan(plan: Plan) {
    setSelectedPlan(plan);
    setMessage("");
    setError("");
  }

  async function handlePayment() {
    if (!selectedPlan || paymentLoading) return;

    setPaymentLoading(true);
    setError("");
    setMessage("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        setError("Your login session has expired. Please sign in again.");
        setPaymentLoading(false);
        return;
      }

      const response = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          planId: selectedPlan.id,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.authorization_url) {
        throw new Error(
          result.error || "Could not start your payment."
        );
      }

      setMessage("Opening secure Paystack payment...");

      window.location.assign(result.authorization_url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected payment error occurred."
      );
      setPaymentLoading(false);
    }
  }

  const styles: Record<string, React.CSSProperties> = {
    page: {
      minHeight: "100vh",
      background: "#080d17",
      color: "#f4f5f7",
      padding: "35px 16px 60px",
      fontFamily: "Arial, sans-serif",
    },
    container: {
      maxWidth: "1000px",
      margin: "0 auto",
    },
    gold: { color: "#e5bd65" },
    card: {
      background: "#111a2a",
      border: "1px solid #26354b",
      borderRadius: "16px",
      padding: "24px",
    },
    button: {
      width: "100%",
      padding: "14px",
      background: "#e5bd65",
      color: "#080d17",
      border: "none",
      borderRadius: "9px",
      fontWeight: "bold",
      cursor: "pointer",
      fontSize: "15px",
    },
  };

  if (loading) {
    return (
      <main style={styles.page}>
        <p style={styles.gold}>Loading membership plans...</p>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <button
          onClick={() => router.push("/dashboard")}
          style={{
            background: "transparent",
            color: "#e5bd65",
            border: "1px solid #35445c",
            borderRadius: 8,
            padding: "10px 15px",
            cursor: "pointer",
          }}
        >
          ← Back to Dashboard
        </button>

        <header style={{ textAlign: "center", margin: "35px 0" }}>
          <h1 style={{ ...styles.gold, letterSpacing: 3 }}>
            ODDSCOPE PREMIUM
          </h1>

          <h2 style={{ fontSize: 30 }}>
            See Beyond the Odds.
          </h2>

          <p style={{ color: "#9ba9bd", lineHeight: 1.7 }}>
            Unlock full access to our sports intelligence and
            premium prediction categories.
          </p>

          <p style={{ ...styles.gold, fontWeight: "bold" }}>
            Your current membership: {membership.toUpperCase()}
          </p>
        </header>

        {membership === "premium" && (
          <div style={{
            ...styles.card,
            marginBottom: 22,
            textAlign: "center",
          }}>
            <h3 style={styles.gold}>Premium Member</h3>
            <p>Your account is marked as Premium.</p>
          </div>
        )}

        {error && (
          <p style={{ color: "#ff8585", lineHeight: 1.6 }}>
            {error}
          </p>
        )}

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: 18,
        }}>
          {plans.map((plan) => (
            <section
              key={plan.id}
              style={{
                ...styles.card,
                border: selectedPlan?.id === plan.id
                  ? "2px solid #e5bd65"
                  : "1px solid #26354b",
              }}
            >
              <h2 style={styles.gold}>{plan.plan_name}</h2>

              <h1 style={{ fontSize: 32, margin: "18px 0" }}>
                ₦{(plan.price_kobo / 100).toLocaleString("en-NG")}
              </h1>

              <p style={{ color: "#9ba9bd" }}>
                {plan.duration_days} days of Premium access
              </p>

              <ul style={{
                color: "#d3d9e3",
                lineHeight: 2,
                paddingLeft: 20,
                minHeight: 145,
              }}>
                <li>Full prediction access</li>
                <li>Accumulator tips</li>
                <li>Over / Under predictions</li>
                <li>Correct Score tips</li>
                <li>Daily 2 and Daily 5 Odds</li>
                <li>Full match analysis</li>
              </ul>

              <button
                style={styles.button}
                disabled={paymentLoading}
                onClick={() => choosePlan(plan)}
              >
                {selectedPlan?.id === plan.id
                  ? "Selected"
                  : "Choose This Plan"}
              </button>
            </section>
          ))}
        </div>

        {selectedPlan && (
          <section style={{
            ...styles.card,
            marginTop: 25,
            textAlign: "center",
            border: "1px solid #e5bd65",
          }}>
            <h2 style={styles.gold}>Your Selected Plan</h2>

            <h3>{selectedPlan.plan_name}</h3>

            <h2 style={styles.gold}>
              ₦{(selectedPlan.price_kobo / 100).toLocaleString("en-NG")}
            </h2>

            <p style={{ color: "#9ba9bd" }}>
              {selectedPlan.duration_days} days of Premium membership.
            </p>

            <button
              style={{
                ...styles.button,
                opacity: paymentLoading ? 0.6 : 1,
                cursor: paymentLoading ? "not-allowed" : "pointer",
              }}
              disabled={paymentLoading}
              onClick={handlePayment}
            >
              {paymentLoading
                ? "Connecting to Paystack..."
                : "Continue to Payment"}
            </button>

            {message && (
              <p style={{ color: "#72d6a0", lineHeight: 1.6 }}>
                {message}
              </p>
            )}
          </section>
        )}

        <p style={{
          color: "#718096",
          textAlign: "center",
          marginTop: 35,
          fontSize: 13,
        }}>
          Payments are processed securely through Paystack.
          ODDSCOPE does not guarantee betting outcomes.
        </p>
      </div>
    </main>
  );
}
