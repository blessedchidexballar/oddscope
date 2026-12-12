
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Fixture = {
  id: string;
  competition: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
};

type Prediction = {
  id: string;
  fixture_id: string;
  category: string;
  market: string;
  selection: string;
  decimal_odds: number;
  confidence: number | null;
  status: string;
};

const categories = [
  { label: "Single Tips", value: "single" },
  { label: "Accumulator", value: "accumulator" },
  { label: "Over / Under", value: "over_under" },
  { label: "Daily 2 Odds", value: "daily_2_odds" },
  { label: "Daily 5 Odds", value: "daily_5_odds" },
  { label: "Correct Score", value: "correct_score" },
];

export default function PredictionsPage() {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [fixtureId, setFixtureId] = useState("");
  const [category, setCategory] = useState("single");
  const [market, setMarket] = useState("");
  const [selection, setSelection] = useState("");
  const [odds, setOdds] = useState("");
  const [confidence, setConfidence] = useState("70");
  const [rationale, setRationale] = useState("");
  const [riskNote, setRiskNote] = useState("");
  const [status, setStatus] = useState("draft");

  async function loadData() {
    const { data: fixtureData, error: fixtureError } =
      await supabase
        .from("fixtures")
        .select("id, competition, home_team, away_team, kickoff_at")
        .order("kickoff_at", { ascending: true });

    if (fixtureError) {
      setMessage("Fixture loading failed: " + fixtureError.message);
      return;
    }

    setFixtures(fixtureData ?? []);

    const { data: predictionData, error: predictionError } =
      await supabase
        .from("predictions")
        .select("*")
        .order("created_at", { ascending: false });

    if (predictionError) {
      setMessage("Prediction loading failed: " + predictionError.message);
      return;
    }

    setPredictions(predictionData ?? []);
  }

  useEffect(() => {
    async function checkAdmin() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();

      if (error || profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      await loadData();
      setChecking(false);
    }

    checkAdmin();
  }, [router]);

  async function createPrediction(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setLoading(true);
    setMessage("Saving prediction...");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage(
          "Login error: " +
            (authError?.message ?? "Please sign in again.")
        );
        return;
      }

      const { data, error } = await supabase
        .from("predictions")
        .insert({
          fixture_id: fixtureId,
          category,
          market,
          selection,
          decimal_odds: Number(odds),
          confidence: Number(confidence),
          rationale,
          risk_note: riskNote,
          status,
          created_by: authData.user.id,
          published_at:
            status === "published"
              ? new Date().toISOString()
              : null,
          reviewed_by:
            status === "published"
              ? authData.user.id
              : null,
        })
        .select();

      if (error) {
        console.error("Prediction save error:", error);
        setMessage("SAVE FAILED: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage(
          "No prediction was returned by the database."
        );
        return;
      }

      setMessage(
        "SUCCESS! Prediction saved. ID: " + data[0].id
      );

      setMarket("");
      setSelection("");
      setOdds("");
      setConfidence("70");
      setRationale("");
      setRiskNote("");
      setStatus("draft");

      await loadData();

    } catch (error) {
      setMessage(
        "Unexpected error: " +
          (error instanceof Error
            ? error.message
            : String(error))
      );
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <main className="container section">
        <p>Checking administrator access...</p>
      </main>
    );
  }

  return (
    <main className="container section">
      <div className="eyebrow">ODDSCOPE CONTROL CENTER</div>
      <h1>Predictions Manager</h1>
      <p>Create, review and publish football predictions.</p>

      <a href="/admin" className="gold-button">
        Back to Admin Dashboard
      </a>

      <section className="section">
        <div className="eyebrow">PREDICTION CREATOR</div>
        <h2>Create New Prediction</h2>

        <form
          onSubmit={createPrediction}
          className="market-card"
        >
          <label>Select Match</label>
          <select
            value={fixtureId}
            onChange={(e) => setFixtureId(e.target.value)}
            required
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          >
            <option value="">Choose a fixture</option>
            {fixtures.map((fixture) => (
              <option key={fixture.id} value={fixture.id}>
                {fixture.home_team} vs {fixture.away_team} —{" "}
                {fixture.competition}
              </option>
            ))}
          </select>

          <label>Prediction Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <label>Market</label>
          <input
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            placeholder="e.g. Match Result, Over 2.5 Goals"
            required
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          />

          <label>Selection</label>
          <input
            value={selection}
            onChange={(e) => setSelection(e.target.value)}
            placeholder="e.g. Arsenal to Win"
            required
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          />

          <label>Decimal Odds</label>
          <input
            type="number"
            min="1.01"
            step="0.01"
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            placeholder="e.g. 1.85"
            required
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          />

          <label>Confidence (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            value={confidence}
            onChange={(e) => setConfidence(e.target.value)}
            required
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          />

          <label>Analysis / Rationale</label>
          <textarea
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Explain the reasons behind this prediction."
            rows={4}
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          />

          <label>Risk Note</label>
          <textarea
            value={riskNote}
            onChange={(e) => setRiskNote(e.target.value)}
            placeholder="Explain possible risks."
            rows={3}
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 18px",
            }}
          />

          <label>Publishing Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{
              width: "100%",
              padding: 12,
              margin: "8px 0 20px",
            }}
          >
            <option value="draft">Save as Draft</option>
            <option value="pending_review">Pending Review</option>
            <option value="published">Publish Now</option>
          </select>

          <button
            type="submit"
            className="gold-button"
            disabled={loading || fixtures.length === 0}
          >
            {loading ? "Saving..." : "Save Prediction"}
          </button>
        </form>

        {message && (
          <p
            style={{
              marginTop: 15,
              overflowWrap: "anywhere",
            }}
          >
            {message}
          </p>
        )}
      </section>

      <section className="section">
        <div className="eyebrow">PREDICTION RECORDS</div>
        <h2>Saved Predictions ({predictions.length})</h2>

        {predictions.length === 0 && (
          <p>No predictions have been created yet.</p>
        )}

        <div className="market-grid">
          {predictions.map((prediction) => {
            const fixture = fixtures.find(
              (item) => item.id === prediction.fixture_id
            );

            return (
              <article
                className="market-card"
                key={prediction.id}
              >
                <div className="eyebrow">
                  {prediction.category}
                </div>

                <h3>
                  {fixture
                    ? `${fixture.home_team} vs ${fixture.away_team}`
                    : "Fixture unavailable"}
                </h3>

                <p>Market: {prediction.market}</p>
                <p>Selection: {prediction.selection}</p>
                <p>Odds: {prediction.decimal_odds}</p>
                <p>
                  Confidence:{" "}
                  {prediction.confidence ?? "Not set"}%
                </p>
                <p>Status: {prediction.status}</p>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
  
