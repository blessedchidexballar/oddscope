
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

      setLoading(false);
    }

    loadPage();
  }, [router]);

  function choosePlan(plan: Plan) {
    setSelectedPlan(plan);
    setMessage("");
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
          <p style={{ color: "#ff8585" }}>{error}</p>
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
              style={styles.button}
              onClick={() => setMessage(
                "Your plan is selected. Secure payment integration is the next step. No payment has been made."
              )}
            >
              Continue to Payment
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
          Secure payment processing will be enabled in the next stage.
          ODDSCOPE does not guarantee betting outcomes.
        </p>
      </div>
    </main>
  );
}
