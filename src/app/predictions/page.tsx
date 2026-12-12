
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Fixture = {
  home_team: string;
  away_team: string;
  competition: string;
};

type Prediction = {
  id: string;
  fixture_id: string | null;
  category: string;
  market: string;
  selection: string;
  decimal_odds: number | null;
  confidence: number | null;
  rationale: string | null;
  risk_note: string | null;
  published_at: string | null;
  fixtures: Fixture | Fixture[] | null;
};

const categories = [
  { label: "All Tips", value: "all" },
  { label: "Single Tips", value: "single" },
  { label: "Accumulator", value: "accumulator" },
  { label: "Over / Under", value: "over_under" },
  { label: "Daily 2 Odds", value: "daily_2_odds" },
  { label: "Daily 5 Odds", value: "daily_5_odds" },
  { label: "Correct Score", value: "correct_score" },
];

function getFixture(
  fixture: Prediction["fixtures"]
): Fixture | null {
  if (!fixture) return null;
  return Array.isArray(fixture)
    ? fixture[0] ?? null
    : fixture;
}

export default function PredictionsPage() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadPredictions = useCallback(async () => {
    setLoading(true);
    setError("");

    let query = supabase
      .from("predictions")
      .select(`
        id,
        fixture_id,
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
          competition
        )
      `)
      .eq("status", "published")
      .order("published_at", { ascending: false });

    if (category !== "all") {
      query = query.eq("category", category);
    }

    const { data, error: queryError } = await query;

    if (queryError) {
      setError(queryError.message);
      setPredictions([]);
    } else {
      setPredictions((data ?? []) as unknown as Prediction[]);
    }

    setLoading(false);
  }, [category]);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions, refreshKey]);

  function retryLoading() {
    setRefreshKey((current) => current + 1);
  }

  return (
    <main className="container section">
      <div className="eyebrow">ODDSCOPE INTELLIGENCE</div>

      <h1>Football Predictions</h1>

      <p>
        See beyond the odds. Explore our published football predictions
        and match analysis.
      </p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          margin: "28px 0",
        }}
      >
        {categories.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setCategory(item.value)}
            className={
              category === item.value
                ? "gold-button"
                : "market-card"
            }
            style={{
              cursor: "pointer",
              padding: "12px 16px",
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        <h2>
          {category === "all"
            ? "All Published Tips"
            : categories.find(
                (item) => item.value === category
              )?.label}
        </h2>

        <span>{predictions.length} predictions</span>
      </div>

      {loading && (
        <div className="market-card">
          <p>Loading published predictions...</p>
        </div>
      )}

      {!loading && error && (
        <div className="market-card">
          <h2>Unable to load predictions</h2>

          <p style={{ color: "#ff7777" }}>{error}</p>

          <button
            className="gold-button"
            onClick={retryLoading}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && predictions.length === 0 && (
        <div className="market-card">
          <h2>No published predictions yet</h2>

          <p>
            New predictions will appear here when they are published
            by the ODDSCOPE team.
          </p>
        </div>
      )}

      {!loading && !error && predictions.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 18,
          }}
        >
          {predictions.map((prediction) => {
            const fixture = getFixture(prediction.fixtures);

            return (
              <article
                className="market-card"
                key={prediction.id}
                style={{ padding: 22 }}
              >
                <div className="eyebrow">
                  {categories.find(
                    (item) => item.value === prediction.category
                  )?.label ?? prediction.category}
                </div>

                <h2 style={{ marginTop: 12 }}>
                  {fixture
                    ? `${fixture.home_team} vs ${fixture.away_team}`
                    : "Match prediction"}
                </h2>

                {fixture?.competition && (
                  <p>{fixture.competition}</p>
                )}

                <hr />

                <p>
                  Market:
                  <br />
                  <strong>{prediction.market}</strong>
                </p>

                <p>
                  Selection:
                  <br />
                  <strong>{prediction.selection}</strong>
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 12,
                    marginTop: 18,
                  }}
                >
                  <div>
                    <p>Decimal Odds</p>
                    <h2>
                      {prediction.decimal_odds != null
                        ? Number(prediction.decimal_odds).toFixed(2)
                        : "N/A"}
                    </h2>
                  </div>

                  <div>
                    <p>Confidence</p>
                    <h2>
                      {prediction.confidence != null
                        ? `${prediction.confidence}%`
                        : "N/A"}
                    </h2>
                  </div>
                </div>

                {prediction.rationale && (
                  <div style={{ marginTop: 16 }}>
                    <strong>Match Analysis</strong>
                    <p>{prediction.rationale}</p>
                  </div>
                )}

                {prediction.risk_note && (
                  <div style={{ marginTop: 12 }}>
                    <strong>Risk Note</strong>
                    <p>{prediction.risk_note}</p>
                  </div>
                )}

                <div
                  className="eyebrow"
                  style={{ marginTop: 20 }}
                >
                  <span>●</span> PUBLISHED
                </div>

                {prediction.published_at && (
                  <p style={{ fontSize: 12, marginTop: 8 }}>
                    Published:{" "}
                    {new Date(
                      prediction.published_at
                    ).toLocaleString()}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 35 }}>
        <Link href="/dashboard">
          ← Back to Member Dashboard
        </Link>
      </div>
    </main>
  );
}
