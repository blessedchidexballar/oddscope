
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Category = {
  label: string;
  value: string;
};

const categories: Category[] = [
  { label: "All Tips", value: "all" },
  { label: "Single Tips", value: "single" },
  { label: "Double Tips", value: "double_tips" },
  { label: "Accumulators", value: "accumulator" },
  { label: "Prime Safe Tips", value: "safe_tips" },
  { label: "Over / Under", value: "over_under" },
  { label: "Daily 2 Odds", value: "daily_2_odds" },
  { label: "Daily 5+ Odds", value: "daily_5_odds" },
  { label: "Daily 10+ Odds", value: "daily_10_odds" },
  { label: "HT / FT", value: "ht_ft" },
  { label: "Half-Time", value: "half_time" },
  { label: "Full-Time", value: "full_time" },
  { label: "Double Chance", value: "double_chance" },
  { label: "Draw No Bet", value: "draw_no_bet" },
  { label: "Correct Score", value: "correct_score" },
  { label: "High Odds Tips", value: "high_odds" },
  { label: "Basketball", value: "basketball" },
  { label: "Tennis", value: "tennis" },
];

const freeCategories = ["single", "accumulator", "over_under"];

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#07111f",
    color: "#f5f7fb",
    padding: "28px 16px 60px",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    maxWidth: 1100,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 14,
    marginBottom: 28,
  },
  brand: {
    color: "#e7bd69",
    fontSize: 25,
    fontWeight: 800,
    letterSpacing: 1,
    margin: 0,
  },
  link: {
    color: "#e7bd69",
    textDecoration: "none",
    fontSize: 14,
    fontWeight: 700,
  },
  heading: {
    fontSize: 27,
    margin: "0 0 8px",
  },
  muted: {
    color: "#8795a9",
    fontSize: 14,
    lineHeight: 1.6,
  },
  categoryList: {
    display: "flex",
    flexWrap: "wrap",
    gap: 9,
    margin: "24px 0",
  },
  categoryButton: {
    border: "1px solid #26364b",
    borderRadius: 8,
    padding: "10px 13px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 16,
  },
  card: {
    background: "#101e30",
    border: "1px solid #26364b",
    borderRadius: 13,
    padding: 19,
  },
  gold: {
    color: "#e7bd69",
  },
  button: {
    display: "inline-block",
    background: "#e7bd69",
    color: "#101827",
    padding: "12px 18px",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: 800,
    fontSize: 13,
  },
};

export default function PredictionsPage() {
  const router = useRouter();

  const [predictions, setPredictions] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  const checkMembership = useCallback(async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      router.replace("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select(
        "role, membership_tier, membership_status, premium_expires_at"
      )
      .eq("id", user.id)
      .single();

    if (profileError) {
      throw profileError;
    }

    const admin = profile?.role === "admin";
    const premium =
      profile?.membership_tier === "premium" &&
      profile?.membership_status === "active" &&
      !!profile?.premium_expires_at &&
      new Date(profile.premium_expires_at).getTime() > Date.now();

    setIsAdmin(admin);
    setIsPremium(premium);
  }, [router]);

  const loadPredictions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await checkMembership();

      const { data, error: predictionError } = await supabase
        .from("predictions")
        .select("*, fixtures(*)")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (predictionError) {
        throw predictionError;
      }

      setPredictions(data || []);
    } catch (err) {
      console.error("Could not load predictions:", err);
      setError("Unable to load predictions. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [checkMembership]);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions]);

  const canAccess = (category: string) =>
    isAdmin || isPremium || freeCategories.includes(category);

  const visiblePredictions = predictions.filter((prediction) => {
    if (
      selectedCategory !== "all" &&
      prediction.category !== selectedCategory
    ) {
      return false;
    }

    return canAccess(prediction.category);
  });

  const lockedCategories = categories.filter(
    (category) =>
      category.value !== "all" && !canAccess(category.value)
  );

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <Link href="/dashboard" style={styles.link}>
            ← Dashboard
          </Link>

          <p style={styles.brand}>ODDSCOPE</p>

          <Link href="/upgrade" style={styles.link}>
            Upgrade to Premium
          </Link>
        </header>

        <section>
          <h1 style={styles.heading}>Football Predictions</h1>
          <p style={styles.muted}>
            Explore published tips, match selections and betting markets.
          </p>
        </section>

        {!isPremium && !isAdmin && (
          <section
            style={{
              ...styles.card,
              marginTop: 22,
              borderColor: "#806333",
            }}
          >
            <h3 style={{ ...styles.gold, marginTop: 0 }}>
              Free Membership
            </h3>

            <p style={styles.muted}>
              You can access Single Tips, Accumulators and Over / Under.
              Upgrade to Premium to unlock all prediction categories.
            </p>

            <Link href="/upgrade" style={styles.button}>
              View Premium Plans
            </Link>
          </section>
        )}

        <nav style={styles.categoryList}>
          {categories.map((category) => {
            const locked =
              category.value !== "all" &&
              !canAccess(category.value);

            const active = selectedCategory === category.value;

            return (
              <button
                key={category.value}
                type="button"
                onClick={() => {
                  if (locked) {
                    router.push("/upgrade");
                    return;
                  }

                  setSelectedCategory(category.value);
                }}
                style={{
                  ...styles.categoryButton,
                  background: active ? "#e7bd69" : "#101e30",
                  color: active ? "#101827" : "#d5dce7",
                  borderColor: active ? "#e7bd69" : "#26364b",
                }}
              >
                {category.label}
                {locked ? " 🔒" : ""}
              </button>
            );
          })}
        </nav>

        {loading && (
          <p style={styles.muted}>Loading predictions...</p>
        )}

        {!loading && error && (
          <section style={styles.card}>
            <p style={{ color: "#ff9c9c" }}>{error}</p>

            <button
              type="button"
              onClick={loadPredictions}
              style={styles.button}
            >
              Try Again
            </button>
          </section>
        )}

        {!loading && !error && visiblePredictions.length === 0 && (
          <section style={styles.card}>
            <h3>No predictions available</h3>

            <p style={styles.muted}>
              There are currently no published predictions in this category.
              Please check again later.
            </p>
          </section>
        )}

        {!loading && !error && visiblePredictions.length > 0 && (
          <div style={styles.grid}>
            {visiblePredictions.map((prediction) => {
              const fixture = Array.isArray(prediction.fixtures)
                ? prediction.fixtures[0]
                : prediction.fixtures;

              const matchName = fixture
                ? `${fixture.home_team || "Home"} vs ${
                    fixture.away_team || "Away"
                  }`
                : prediction.match_name ||
                  prediction.title ||
                  "Match prediction";

              const selection =
                prediction.selection ||
                prediction.pick ||
                prediction.market ||
                prediction.title ||
                "See prediction details";

              return (
                <article
                  key={prediction.id}
                  style={styles.card}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        ...styles.gold,
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                      }}
                    >
                      {prediction.category?.replaceAll("_", " ") ||
                        "Prediction"}
                    </span>

                    <span
                      style={{
                        color: "#78d6a2",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      PUBLISHED
                    </span>
                  </div>

                  <h3 style={{ fontSize: 18, margin: "17px 0 8px" }}>
                    {matchName}
                  </h3>

                  {fixture?.league && (
                    <p style={styles.muted}>
                      {fixture.league}
                    </p>
                  )}

                  <div
                    style={{
                      background: "#0a1625",
                      borderRadius: 9,
                      padding: 14,
                      marginTop: 15,
                    }}
                  >
                    <p
                      style={{
                        color: "#8795a9",
                        fontSize: 10,
                        margin: "0 0 7px",
                      }}
                    >
                      PREDICTION
                    </p>

                    <strong
                      style={{
                        color: "#e7bd69",
                        fontSize: 17,
                      }}
                    >
                      {selection}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 12,
                      marginTop: 17,
                    }}
                  >
                    <div>
                      <p
                        style={{
                          color: "#8795a9",
                          fontSize: 10,
                          margin: 0,
                        }}
                      >
                        ODDS
                      </p>

                      <strong style={{ fontSize: 21 }}>
                        {prediction.odds ?? "—"}
                      </strong>
                    </div>

                    <div>
                      <p
                        style={{
                          color: "#8795a9",
                          fontSize: 10,
                          margin: 0,
                        }}
                      >
                        CONFIDENCE
                      </p>

                      <strong
                        style={{
                          color: "#78d6a2",
                          fontSize: 23,
                        }}
                      >
                        {prediction.confidence != null
                          ? `${prediction.confidence}%`
                          : "—"}
                      </strong>
                    </div>
                  </div>

                  {prediction.rationale && (
                    <div style={{ marginTop: 17 }}>
                      <p
                        style={{
                          ...styles.gold,
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        ANALYSIS
                      </p>

                      <p style={styles.muted}>
                        {prediction.rationale}
                      </p>
                    </div>
                  )}

                  {prediction.risk_note && (
                    <div style={{ marginTop: 17 }}>
                      <p
                        style={{
                          color: "#e6a36f",
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        RISK NOTE
                      </p>

                      <p style={styles.muted}>
                        {prediction.risk_note}
                      </p>
                    </div>
                  )}

                  {fixture?.kickoff_time && (
                    <p style={styles.muted}>
                      Kick-off:{" "}
                      {new Date(fixture.kickoff_time).toLocaleString()}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {!loading &&
          !error &&
          lockedCategories.length > 0 &&
          selectedCategory === "all" && (
            <section style={{ ...styles.card, marginTop: 25 }}>
              <h3 style={styles.gold}>Unlock all predictions</h3>

              <p style={styles.muted}>
                Premium members can access Correct Score, Daily Odds,
                HT / FT, Double Chance, Draw No Bet and other premium
                categories.
              </p>

              <Link href="/upgrade" style={styles.button}>
                Upgrade Now
              </Link>
            </section>
          )}
      </div>
    </main>
  );
  }
      
