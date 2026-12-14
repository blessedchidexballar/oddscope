
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Fixture = {
  home_team: string;
  away_team: string;
  competition: string;
  kickoff_at: string;
};

type Prediction = {
  id: string;
  category: string;
  market: string;
  selection: string;
  decimal_odds: number;
  confidence: number;
  rationale: string | null;
  risk_note: string | null;
  published_at: string | null;
  fixtures: Fixture | Fixture[] | null;
};

const categories = [
  { label: "All Tips", value: "all" },
  { label: "Single Tips", value: "single" },
  { label: "Double Tips", value: "double_tips" },
  { label: "Accumulator Tips", value: "accumulator" },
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

const freeCategories = [
  "single",
  "accumulator",
  "over_under",
];

const premiumCategories = categories
  .map((item) => item.value)
  .filter(
    (value) =>
      value !== "all" && !freeCategories.includes(value)
  );

const categoryName = (value: string) =>
  categories.find((item) => item.value === value)?.label ?? value;

export default function PredictionsPage() {
  const router = useRouter();

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [accessLoading, setAccessLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkMembership() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select(
              "role, membership_tier, membership_status, premium_expires_at"
            )
            .eq("id", user.id)
            .single();

        if (!active) return;

        if (profileError || !profile) {
          setError(
            "Could not verify your membership. Please try again."
          );
          setAccessLoading(false);
          setLoading(false);
          return;
        }

        const admin = profile.role === "admin";

        const premium =
          profile.membership_tier === "premium" &&
          profile.membership_status === "active" &&
          !!profile.premium_expires_at &&
          new Date(profile.premium_expires_at).getTime() >
            Date.now();

        setIsAdmin(admin);
        setIsPremium(premium);
        setAccessLoading(false);
      } catch (err) {
        console.error("Membership check failed:", err);

        if (active) {
          setError("Unable to verify your membership.");
          setAccessLoading(false);
          setLoading(false);
        }
      }
    }

    checkMembership();

    return () => {
      active = false;
    };
  }, [router]);

  const loadPredictions = useCallback(async () => {
    if (accessLoading) return;

    setLoading(true);
    setError("");

    try {
      let query = supabase
        .from("predictions")
        .select(`
          id,
          category,
          market,
          selection,
          decimal_odds,
          confidence,
          rationale,
          risk_note,
          published_at,
          fixtures (
            home_team,
            away_team,
            competition,
            kickoff_at
          )
        `)
        .eq("status", "published")
        .order("published_at", { ascending: false });

      if (activeCategory !== "all") {
        query = query.eq("category", activeCategory);
      }

      const { data, error: queryError } = await query;

      if (queryError) {
        console.error("Prediction loading failed:", queryError);
        setError(queryError.message);
        setPredictions([]);
      } else {
        setPredictions((data ?? []) as unknown as Prediction[]);
      }
    } catch (err) {
      console.error("Unexpected prediction error:", err);
      setError("Unable to load predictions. Please try again.");
      setPredictions([]);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, accessLoading]);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions, refreshKey]);

  function selectCategory(value: string) {
    if (
      !isAdmin &&
      !isPremium &&
      premiumCategories.includes(value)
    ) {
      router.push("/upgrade");
      return;
    }

    setActiveCategory(value);
  }

  const styles: Record<string, CSSProperties> = {
    page: {
      minHeight: "100vh",
      background: "#080d17",
      color: "#f4f5f7",
      padding: "30px 16px 70px",
    },
    card: {
      background: "linear-gradient(145deg, #142033, #0e1725)",
      border: "1px solid #2a3b53",
      borderRadius: 13,
      padding: 20,
    },
  };

  if (accessLoading) {
    return (
      <main style={styles.page}>
        <p style={{ color: "#e5bd65" }}>
          Checking membership...
        </p>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={{ maxWidth: 1050, margin: "auto" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 15,
            borderBottom: "1px solid #253044",
            paddingBottom: 22,
          }}
        >
          <div>
            <div
              style={{
                color: "#d9ae52",
                fontWeight: 800,
                letterSpacing: 3,
                fontSize: 20,
              }}
            >
              ODDSCOPE
            </div>

            <div
              style={{
                color: "#8490a3",
                fontSize: 10,
                letterSpacing: 3,
                marginTop: 4,
              }}
            >
              SEE BEYOND THE ODDS
            </div>
          </div>

          <Link
            href="/dashboard"
            style={{
              color: "#e5bd65",
              textDecoration: "none",
              border: "1px solid #5d4a27",
              borderRadius: 8,
              padding: "10px 15px",
              fontSize: 13,
            }}
          >
            My Dashboard
          </Link>
        </header>

        <section style={{ padding: "38px 0 25px" }}>
          <div
            style={{
              color: "#d9ae52",
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 3,
            }}
          >
            SPORTS INTELLIGENCE
          </div>

          <h1
            style={{
              fontSize: "clamp(30px, 6vw, 46px)",
              margin: "12px 0",
              lineHeight: 1.1,
            }}
          >
            Premium Predictions
          </h1>

          <p
            style={{
              color: "#9aa5b5",
              fontSize: 14,
              lineHeight: 1.7,
              maxWidth: 600,
            }}
          >
            Explore published match analysis, carefully selected
            markets and prediction insights.
          </p>

          <p
            style={{
              color: "#e5bd65",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            Membership:{" "}
            {isAdmin ? "ADMIN" : isPremium ? "PREMIUM" : "FREE"}
          </p>
        </section>

        {!isPremium && !isAdmin && (
          <div
            style={{
              ...styles.card,
              marginBottom: 22,
              borderColor: "#80632e",
            }}
          >
            <h3 style={{ color: "#e5bd65", marginTop: 0 }}>
              Unlock All Predictions
            </h3>

            <p
              style={{
                color: "#aab5c5",
                fontSize: 13,
                lineHeight: 1.7,
              }}
            >
              Upgrade to Premium to unlock Double Tips, Prime Safe
              Tips, Daily 2, 5+ and 10+ Odds, HT/FT, Half-Time,
              Full-Time, Double Chance, Draw No Bet, Correct Score,
              High Odds, Basketball and Tennis predictions.
            </p>

            <Link
              href="/upgrade"
              style={{
                display: "inline-block",
                background: "#e5bd65",
                color: "#080d17",
                textDecoration: "none",
                padding: "11px 18px",
                borderRadius: 7,
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              Upgrade to Premium
            </Link>
          </div>
        )}

        <section
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            marginBottom: 28,
          }}
        >
          {categories.map((category) => {
            const locked =
              !isAdmin &&
              !isPremium &&
              premiumCategories.includes(category.value);

            return (
              <button
                key={category.value}
                onClick={() => selectCategory(category.value)}
                style={{
                  background:
                    activeCategory === category.value
                      ? "#d9ae52"
                      : "#121b2a",
                  color:
                    activeCategory === category.value
                      ? "#111827"
                      : locked
                        ? "#d9ae52"
                        : "#c1c9d5",
                  border: "1px solid",
                  borderColor:
                    activeCategory === category.value
                      ? "#d9ae52"
                      : "#2a374b",
                  padding: "10px 15px",
                  borderRadius: 7,
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {category.label}
                {locked ? " 🔒" : ""}
              </button>
            );
          })}
        </section>

        <section
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ fontSize: 20, margin: 0 }}>
              Published Tips
            </h2>

            <p style={{ color: "#8793a5", fontSize: 12 }}>
              {predictions.length} prediction(s) available
            </p>
          </div>

          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading}
            style={{
              background: "#182438",
              color: "#e5bd65",
              border: "1px solid #34435b",
              borderRadius: 7,
              padding: "10px 16px",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </section>

        {loading && (
          <div
            style={{
              ...styles.card,
              color: "#d9ae52",
              textAlign: "center",
            }}
          >
            Loading predictions...
          </div>
        )}

        {!loading && error && (
          <div
            style={{
              background: "#25151b",
              border: "1px solid #63313d",
              padding: 22,
              borderRadius: 10,
            }}
          >
            <p style={{ color: "#ff9b9b" }}>{error}</p>

            <button
              onClick={() => setRefreshKey((value) => value + 1)}
              style={{
                padding: "10px 15px",
                background: "#d9ae52",
                border: 0,
                borderRadius: 6,
                cursor: "pointer",
              }}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && predictions.length === 0 && (
          <div
            style={{
              ...styles.card,
              padding: 35,
              textAlign: "center",
            }}
          >
            <h3 style={{ color: "#e5bd65" }}>
              No Published Predictions Yet
            </h3>

            <p style={{ color: "#9aa5b5", fontSize: 13 }}>
              New tips will appear here when they are published.
            </p>
          </div>
        )}

        {!loading && !error && predictions.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
              gap: 17,
            }}
          >
            {predictions.map((prediction) => {
              const fixture = Array.isArray(prediction.fixtures)
                ? prediction.fixtures[0]
                : prediction.fixtures;

              return (
                <article
                  key={prediction.id}
                  style={styles.card}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 20,
                    }}
                  >
                    <span
                      style={{
                        color: "#e5bd65",
                        background: "#332b1b",
                        padding: "7px 10px",
                        borderRadius: 5,
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      {categoryName(
                        prediction.category
                      ).toUpperCase()}
                    </span>

                    <span
                      style={{
                        color: "#78d6a2",
                        fontSize: 10,
                        fontWeight: 800,
                      }}
                    >
                      PUBLISHED
                    </span>
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      marginBottom: 20,
                    }}
                  >
                    <p
                      style={{
                        color: "#8795a9",
                        fontSize: 11,
                        marginBottom: 10,
                      }}
                    >
                      {fixture?.competition ?? "Sports"}
                    </p>

                    <h3
                      style={{
                        fontSize: 19,
                        lineHeight: 1.4,
                        margin: 0,
                      }}
                    >
                      {fixture
                        ? `${fixture.home_team} vs ${fixture.away_team}`
                        : "Match information unavailable"}
                    </h3>

                    {fixture?.kickoff_at && (
                      <p
                        style={{
                          color: "#8490a3",
                          fontSize: 11,
                          marginTop: 9,
                        }}
                      >
                        {new Date(
                          fixture.kickoff_at
                        ).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      background: "#091321",
                      border: "1px solid #26364d",
                      borderRadius: 9,
                      padding: 15,
                    }}
                  >
                    <p
                      style={{
                        color: "#8290a4",
                        fontSize: 10,
                        margin: "0 0 6px",
                      }}
                    >
                      MARKET
                    </p>

                    <p
                      style={{
                        fontWeight: 700,
                        margin: "0 0 15px",
                      }}
                    >
                      {prediction.market}
                    </p>

                    <p
                      style={{
                        color: "#8290a4",
                        fontSize: 10,
                        margin: "0 0 6px",
                      }}
                    >
                      PREDICTED SELECTION
                    </p>

                    <p
                      style={{
                        color: "#e5bd65",
                        fontWeight: 800,
                        fontSize: 17,
                        margin: 0,
                      }}
                    >
                      {prediction.selection}
                    </p>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 10,
                      marginTop: 15,
                    }}
                  >
                    <div
                      style={{
                        background: "#182438",
                        borderRadius: 8,
                        padding: 13,
                      }}
                    >
                      <p
                        style={{
                          color: "#8795a9",
                          fontSize: 10,
                          margin: 0,
                        }}
                      >
                        DECIMAL ODDS
                      </p>

                      <strong
                        style={{
                          color: "#e5bd65",
                          fontSize: 23,
                        }}
                      >
                        {Number(
                          prediction.decimal_odds
                        ).toFixed(2)}
                      </strong>
                    </div>

                    <div
                      style={{
                        background: "#182438",
                        borderRadius: 8,
                        padding: 13,
                      }}
                    >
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
                 
