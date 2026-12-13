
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

export default function AdminPricingPage() {
  const router = useRouter();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [days, setDays] = useState("30");
  const [price, setPrice] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadPlans() {
    const { data, error } = await supabase
      .from("subscription_plans")
      .select("*")
      .order("duration_days", { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setPlans(data || []);
  }

  useEffect(() => {
    async function checkAdmin() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      await loadPlans();
      setLoading(false);
    }

    checkAdmin();
  }, [router]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDays("30");
    setPrice("");
  }

  function editPlan(plan: Plan) {
    setEditingId(plan.id);
    setName(plan.plan_name);
    setDays(String(plan.duration_days));
    setPrice(String(plan.price_kobo / 100));
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePlan() {
    setError("");
    setMessage("");

    const duration = Number(days);
    const amount = Number(price);

    if (!name.trim() || !Number.isInteger(duration) ||
        duration <= 0 || !Number.isFinite(amount) || amount < 0) {
      setError("Enter a valid plan name, duration and price.");
      return;
    }

    setSaving(true);

    const planData = {
      plan_name: name.trim(),
      duration_days: duration,
      price_kobo: Math.round(amount * 100),
    };

    const result = editingId
      ? await supabase
          .from("subscription_plans")
          .update(planData)
          .eq("id", editingId)
      : await supabase
          .from("subscription_plans")
          .insert(planData);

    setSaving(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    setMessage(editingId ? "Plan updated successfully." : "New plan added successfully.");
    resetForm();
    await loadPlans();
  }

  async function togglePlan(plan: Plan) {
    setError("");
    setMessage("");

    const { error } = await supabase
      .from("subscription_plans")
      .update({ is_active: !plan.is_active })
      .eq("id", plan.id);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage("Plan status updated.");
    await loadPlans();
  }

  async function deletePlan(plan: Plan) {
    if (!window.confirm(`Delete the ${plan.plan_name} plan?`)) return;

    setError("");
    setMessage("");

    const { error } = await supabase
      .from("subscription_plans")
      .delete()
      .eq("id", plan.id);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage("Plan deleted.");
    await loadPlans();
  }

  const styles: Record<string, React.CSSProperties> = {
    page: {
      minHeight: "100vh",
      background: "#080d17",
      color: "#f4f5f7",
      padding: "28px 16px 60px",
      fontFamily: "Arial, sans-serif",
    },
    container: {
      maxWidth: "850px",
      margin: "0 auto",
    },
    gold: { color: "#e5bd65" },
    card: {
      background: "#111a2a",
      border: "1px solid #26354b",
      borderRadius: "14px",
      padding: "20px",
      marginTop: "18px",
    },
    input: {
      width: "100%",
      padding: "13px",
      background: "#080d17",
      border: "1px solid #35445c",
      borderRadius: "8px",
      color: "white",
      marginTop: "7px",
      marginBottom: "16px",
      boxSizing: "border-box",
      fontSize: "15px",
    },
    button: {
      padding: "12px 17px",
      background: "#e5bd65",
      color: "#080d17",
      border: "none",
      borderRadius: "8px",
      fontWeight: "bold",
      cursor: "pointer",
    },
    secondary: {
      padding: "10px 13px",
      background: "#26354b",
      color: "white",
      border: "1px solid #40516b",
      borderRadius: "8px",
      cursor: "pointer",
    },
  };

  if (loading) {
    return (
      <main style={styles.page}>
        <p style={styles.gold}>Loading pricing manager...</p>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <button
          style={styles.secondary}
          onClick={() => router.push("/admin")}
        >
          ← Back to Admin
        </button>

        <h1 style={{ ...styles.gold, marginTop: 25 }}>
          ODDSCOPE
        </h1>

        <h2>Subscription Pricing Manager</h2>

        <p style={{ color: "#9ba9bd", lineHeight: 1.6 }}>
          Create plans, change prices and manage which
          subscription plans members can purchase.
        </p>

        <section style={styles.card}>
          <h3 style={styles.gold}>
            {editingId ? "Edit Subscription Plan" : "Add New Plan"}
          </h3>

          <label>Plan Name</label>
          <input
            style={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Example: 30 Days"
          />

          <label>Duration (days)</label>
          <input
            style={styles.input}
            type="number"
            min="1"
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />

          <label>Price (Naira ₦)</label>
          <input
            style={styles.input}
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Example: 5000"
          />

          {error && (
            <p style={{ color: "#ff8585" }}>{error}</p>
          )}

          {message && (
            <p style={{ color: "#72d6a0" }}>{message}</p>
          )}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              style={styles.button}
              onClick={savePlan}
              disabled={saving}
            >
              {saving ? "Saving..." : editingId ? "Update Plan" : "Add Plan"}
            </button>

            {editingId && (
              <button style={styles.secondary} onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </section>

        <h2 style={{ marginTop: 35 }}>Existing Plans</h2>

        {plans.length === 0 && (
          <p style={{ color: "#9ba9bd" }}>No plans found.</p>
        )}

        {plans.map((plan) => (
          <section key={plan.id} style={styles.card}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}>
              <div>
                <h3 style={styles.gold}>{plan.plan_name}</h3>
                <p>{plan.duration_days} days</p>
                <h2>
                  ₦{(plan.price_kobo / 100).toLocaleString("en-NG")}
                </h2>
                <p style={{
                  color: plan.is_active ? "#72d6a0" : "#ff8585",
                  fontWeight: "bold",
                }}>
                  {plan.is_active ? "ACTIVE" : "INACTIVE"}
                </p>
              </div>

              <div style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                justifyContent: "center",
              }}>
                <button
                  style={styles.secondary}
                  onClick={() => editPlan(plan)}
                >
                  Edit
                </button>

                <button
                  style={styles.secondary}
                  onClick={() => togglePlan(plan)}
                >
                  {plan.is_active ? "Deactivate" : "Activate"}
                </button>

                <button
                  style={{
                    ...styles.secondary,
                    color: "#ff8585",
                  }}
                  onClick={() => deletePlan(plan)}
                >
                  Delete
                </button>
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
