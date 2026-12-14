
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Prediction = {
  id: string;
  fixture_id: string;
  category: string;
  market: string;
  selection: string;
  decimal_odds: number;
  confidence: number;
  status: string;
};

type Fixture = {
  id: string;
  competition: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
};

type PredictionResult = {
  id: string;
  prediction_id: string;
  result: string;
  settlement_note: string | null;
};

type ResultRow = Prediction & {
  fixture: Fixture | null;
  savedResult: PredictionResult | null;
};

const resultOptions = [
  "pending",
  "won",
  "lost",
  "void",
  "half_won",
  "half_lost",
];

export default function AdminResultsPage() {
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const { data: predictions, error: predictionError } =
      await supabase
        .from("predictions")
        .select(
          "id, fixture_id, category, market, selection, decimal_odds, confidence, status"
        )
        .in("status", ["published", "settled"])
        .order("created_at", { ascending: false });

    if (predictionError) {
      setMessage("Could not load predictions: " + predictionError.message);
      setLoading(false);
      return;
    }

    const predictionList = predictions ?? [];
    const fixtureIds = [
      ...new Set(predictionList.map((item) => item.fixture_id)),
    ];
    const predictionIds = predictionList.map((item) => item.id);

    let fixtures: Fixture[] = [];
    let savedResults: PredictionResult[] = [];

    if (fixtureIds.length > 0) {
      const { data, error } = await supabase
        .from("fixtures")
        .select("id, competition, home_team, away_team, kickoff_at")
        .in("id", fixtureIds);

      if (error) {
        setMessage("Could not load fixtures: " + error.message);
        setLoading(false);
        return;
      }

      fixtures = data ?? [];
    }

    if (predictionIds.length > 0) {
      const { data, error } = await supabase
        .from("prediction_results")
        .select("id, prediction_id, result, settlement_note")
        .in("prediction_id", predictionIds);

      if (error) {
        setMessage("Could not load results: " + error.message);
        setLoading(false);
        return;
      }

      savedResults = data ?? [];
    }

    const combined: ResultRow[] = predictionList.map((prediction) => ({
      ...prediction,
      fixture:
        fixtures.find((fixture) => fixture.id === prediction.fixture_id) ??
        null,
      savedResult:
        savedResults.find(
          (result) => result.prediction_id === prediction.id
        ) ?? null,
    }));

    setRows(combined);

    const nextResults: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};

    combined.forEach((row) => {
      nextResults[row.id] = row.savedResult?.result ?? "pending";
      nextNotes[row.id] = row.savedResult?.settlement_note ?? "";
    });

    setResults(nextResults);
    setNotes(nextNotes);
    setLoading(false);
  }, []);

  useEffect(() => {
    async function checkAdmin() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage("Please sign in to access Results Manager.");
        setChecking(false);
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();

      if (error || profile?.role !== "admin") {
        setMessage("Administrator access required.");
        setChecking(false);
        return;
      }

      setChecking(false);
      await loadData();
    }

    checkAdmin();
  }, [loadData]);

  async function saveResult(predictionId: string) {
    setMessage("");

    const selectedResult = results[predictionId];

    if (!resultOptions.includes(selectedResult)) {
      setMessage("Please select a valid result.");
      return;
    }

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      setMessage("Your session has expired. Please sign in again.");
      return;
    }

    const existing = rows.find((row) => row.id === predictionId);
    if (!existing) return;

    const resultPayload = {
      result: selectedResult,
      settlement_note: notes[predictionId]?.trim() || null,
      settled_at:
        selectedResult === "pending" ? null : new Date().toISOString(),
      settled_by:
        selectedResult === "pending" ? null : authData.user.id,
    };

    let saveError;

    if (existing.savedResult) {
      const response = await supabase
        .from("prediction_results")
        .update(resultPayload)
        .eq("id", existing.savedResult.id);

      saveError = response.error;
    } else {
      const response = await supabase
        .from("prediction_results")
        .insert({
          prediction_id: predictionId,
          ...resultPayload,
        });

      saveError = response.error;
    }

    if (saveError) {
      setMessage("Could not save result: " + saveError.message);
      return;
    }

    const newStatus =
      selectedResult === "pending" ? "published" : "settled";

    const { error: statusError } = await supabase
      .from("predictions")
      .update({ status: newStatus })
      .eq("id", predictionId);

    if (statusError) {
      setMessage(
        "Result saved, but prediction status update failed: " +
          statusError.message
      );
      await loadData();
      return;
    }

    setMessage("Prediction result saved successfully.");
    await loadData();
  }

  if (checking) {
    return (
      <main className="container section">
        <p>Checking administrator access...</p>
      </main>
    );
  }

  const settledCount = rows.filter(
    (row) => row.status === "settled"
  ).length;

  const wonCount = rows.filter(
    (row) => row.savedResult?.result === "won"
  ).length;

  const lostCount = rows.filter(
    (row) => row.savedResult?.result === "lost"
  ).length;

  return (
    <main className="container section">
      <div className="eyebrow">ODDSCOPE CONTROL CENTER</div>
      <h1>Results Manager</h1>
      <p>Review and settle published predictions.</p>

      {message && (
        <p style={{ margin: "15px 0", color: "#d5b45b" }}>
          {message}
        </p>
      )}

      <div className="market-grid">
        <article className="market-card">
          <h3>Total Predictions</h3>
          <p>{rows.length}</p>
        </article>

        <article className="market-card">
          <h3>Settled</h3>
          <p>{settledCount}</p>
        </article>

        <article className="market-card">
          <h3>Won</h3>
          <p>{wonCount}</p>
        </article>

        <article className="market-card">
          <h3>Lost</h3>
          <p>{lostCount}</p>
        </article>
      </div>

      <div style={{ marginTop: 25 }}>
        <button
          type="button"
          className="gold-button"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Results"}
        </button>
      </div>

      <section className="section">
        <h2>Published Predictions</h2>

        {!loading && rows.length === 0 && (
          <p>No published predictions available for settlement.</p>
        )}

        <div className="market-grid">
          {rows.map((row) => (
            <article className="market-card" key={row.id}>
              <div className="eyebrow">
                {row.fixture?.competition ?? "Competition unavailable"}
              </div>

              <h3>
                {row.fixture
                  ? `${row.fixture.home_team} vs ${row.fixture.away_team}`
                  : "Fixture unavailable"}
              </h3>

              <p><strong>Category:</strong> {row.category}</p>
              <p><strong>Market:</strong> {row.market}</p>
              <p><strong>Selection:</strong> {row.selection}</p>
              <p><strong>Odds:</strong> {row.decimal_odds}</p>
              <p><strong>Confidence:</strong> {row.confidence}%</p>
              <p><strong>Prediction status:</strong> {row.status}</p>

              <label>Match Result</label>
              <select
                value={results[row.id] ?? "pending"}
                onChange={(e) =>
                  setResults((previous) => ({
                    ...previous,
                    [row.id]: e.target.value,
                  }))
                }
                style={{
                  width: "100%",
                  padding: 12,
                  margin: "8px 0 15px",
                }}
              >
                <option value="pending">Pending</option>
                <option value="won">Won</option>
                <option value="lost">Lost</option>
                <option value="void">Void</option>
                <option value="half_won">Half-Won</option>
                <option value="half_lost">Half-Lost</option>
              </select>

              <label>Settlement Note</label>
              <textarea
                value={notes[row.id] ?? ""}
                onChange={(e) =>
                  setNotes((previous) => ({
                    ...previous,
                    [row.id]: e.target.value,
                  }))
                }
                placeholder="Optional result note"
                rows={3}
                style={{
                  width: "100%",
                  padding: 12,
                  margin: "8px 0 15px",
                }}
              />

              <button
                type="button"
                className="gold-button"
                onClick={() => saveResult(row.id)}
              >
                Save Result
              </button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
    
