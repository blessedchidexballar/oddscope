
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
  fixture_id: string | null;
  category: string;
  market: string;
  selection: string;
  decimal_odds: number | null;
  confidence: number | null;
  status: string;
  rationale?: string | null;
  risk_note?: string | null;
};

const categories = [
  { label: "Single Tips", value: "single" },
  { label: "Double Tips", value: "double_tips" },
  { label: "Accumulator Tips", value: "accumulator" },
  { label: "Prime Safe Tips", value: "safe_tips" },
  { label: "Over / Under", value: "over_under" },
  { label: "Daily 2 Odds", value: "daily_2_odds" },
  { label: "Daily 5+ Odds", value: "daily_5_odds" },
  { label: "Daily 10+ Odds", value: "daily_10_odds" },
  { label: "HT / FT", value: "ht_ft" },
  { label: "Half-Time Predictions", value: "half_time" },
  { label: "Full-Time Predictions", value: "full_time" },
  { label: "Double Chance", value: "double_chance" },
  { label: "Draw No Bet", value: "draw_no_bet" },
  { label: "Correct Score", value: "correct_score" },
  { label: "High Odds Tips", value: "high_odds" },
  { label: "Basketball Tips", value: "basketball" },
  { label: "Tennis Tips", value: "tennis" },
];

const categoryLabels: Record<string, string> = Object.fromEntries(
  categories.map((item) => [item.value, item.label])
);

export default function PredictionsPage() {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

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
      return false;
    }

    setFixtures(fixtureData ?? []);

    const { data: predictionData, error: predictionError } =
      await supabase
        .from("predictions")
        .select("*")
        .order("created_at", { ascending: false });

    if (predictionError) {
      setMessage("Prediction loading failed: " + predictionError.message);
      return false;
    }

    setPredictions(predictionData ?? []);
    return true;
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

  function resetForm() {
    setEditingId(null);
    setFixtureId("");
    setCategory("single");
    setMarket("");
    setSelection("");
    setOdds("");
    setConfidence("70");
    setRationale("");
    setRiskNote("");
    setStatus("draft");
  }

  function editPrediction(prediction: Prediction) {
    setEditingId(prediction.id);
    setFixtureId(prediction.fixture_id ?? "");
    setCategory(prediction.category);
    setMarket(prediction.market);
    setSelection(prediction.selection);
    setOdds(
      prediction.decimal_odds !== null
        ? String(prediction.decimal_odds)
        : ""
    );
    setConfidence(
      prediction.confidence !== null
        ? String(prediction.confidence)
        : "70"
    );
    setRationale(prediction.rationale ?? "");
    setRiskNote(prediction.risk_note ?? "");
    setStatus(prediction.status);

    setMessage("Editing prediction. Make your changes below.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function createPrediction(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!Number.isFinite(Number(odds)) || Number(odds) <= 1) {
      setMessage("Please enter valid decimal odds greater than 1.00.");
      return;
    }

    if (
      !Number.isFinite(Number(confidence)) ||
      Number(confidence) < 0 ||
      Number(confidence) > 100
    ) {
      setMessage("Confidence must be between 0 and 100.");
      return;
    }

    setLoading(true);
    setMessage(
      editingId ? "Updating prediction..." : "Saving prediction..."
    );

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

      const predictionData = {
        fixture_id: fixtureId,
        category,
        market: market.trim(),
        selection: selection.trim(),
        decimal_odds: Number(odds),
        confidence: Number(confidence),
        rationale,
        risk_note: riskNote,
        status,
        published_at:
          status === "published"
            ? new Date().toISOString()
            : null,
        reviewed_by:
          status === "published"
            ? authData.user.id
            : null,
      };

      let error;

      if (editingId) {
        const result = await supabase
          .from("predictions")
          .update(predictionData)
          .eq("id", editingId)
          .select();

        error = result.error;

        if (!error && (!result.data || result.data.length === 0)) {
          setMessage("Update failed: no record was returned.");
          return;
        }
      } else {
        const result = await supabase
          .from("predictions")
          .insert({
            ...predictionData,
            created_by: authData.user.id,
          })
          .select();

        error = result.error;

        if (!error && (!result.data || result.data.length === 0)) {
          setMessage("Save failed: no record was returned.");
          return;
        }
      }

      if (error) {
        setMessage("SAVE FAILED: " + error.message);
        return;
      }

      const wasEditing = Boolean(editingId);
      const savedStatus = status;

      resetForm();

      const refreshed = await loadData();

      if (refreshed) {
        setMessage(
          wasEditing
            ? "SUCCESS! Prediction updated."
            : savedStatus === "published"
              ? "SUCCESS! Prediction published."
              : "SUCCESS! Prediction saved."
        );
      }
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

  async function publishPrediction(id: string) {
    if (!window.confirm("Publish this prediction now?")) {
      return;
    }

    setLoading(true);
    setMessage("Publishing prediction...");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage("Please sign in again.");
        return;
      }

      const { data, error } = await supabase
        .from("predictions")
        .update({
          status: "published",
          published_at: new Date().toISOString(),
          reviewed_by: authData.user.id,
        })
        .eq("id", id)
        .select();

      if (error) {
        setMessage("PUBLISH FAILED: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage("Publish failed: prediction was not updated.");
        return;
      }

      await loadData();
      setMessage("SUCCESS! Prediction published.");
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

  async function deletePrediction(id: string) {
    if (
      !window.confirm(
        "Are you sure you want to permanently delete this prediction?"
      )
    ) {
      return;
    }

    setLoading(true);
    setMessage("Deleting prediction...");

    try {
      const { data, error } = await supabase
        .from("predictions")
        .delete()
        .eq("id", id)
        .select();

      if (error) {
        setMessage("DELETE FAILED: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage("Delete failed: no prediction was deleted.");
        return;
      }

      if (editingId === id) {
        resetForm();
      }

      await loadData();
      setMessage("SUCCESS! Prediction deleted.");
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
      <p>Create, edit, publish and manage predictions.</p>

      <a href="/admin" className="gold-button">
        Back to Admin Dashboard
      </a>

      <section className="section">
        <div className="eyebrow">PREDICTION CREATOR</div>

        <h2>
          {editingId ? "Edit Prediction" : "Create New Prediction"}
        </h2>

        <form onSubmit={createPrediction} className="market-card">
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
            required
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
            placeholder="e.g. Both Teams to Score, Corners, Cards, Asian Handicap"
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
            {loading
              ? "Saving..."
              : editingId
                ? "Update Prediction"
                : "Save Prediction"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={loading}
              style={{ marginLeft: 10 }}
            >
              Cancel Edit
            </button>
          )}
        </form>

        {message && (
          <p style={{ marginTop: 15, overflowWrap: "anywhere" }}>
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
                  {categoryLabels[prediction.category] ??
                    prediction.category}
                </div>

                <h3>
                  {fixture
                    ? `${fixture.home_team} vs ${fixture.away_team}`
                    : "Fixture unavailable"}
                </h3>

                <p>Market: {prediction.market}</p>
                <p>Selection: {prediction.selection}</p>
                <p>Odds: {prediction.decimal_odds ?? "Not set"}</p>
                <p>
                  Confidence: {prediction.confidence ?? "Not set"}%
                </p>
                <p>Status: {prediction.status}</p>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    marginTop: 16,
                  }}
                >
                  <button
                    type="button"
                    className="gold-button"
                    disabled={loading}
                    onClick={() => editPrediction(prediction)}
                  >
                    Edit
                  </button>

                  {prediction.status !== "published" && (
                    <button
                      type="button"
                      className="gold-button"
                      disabled={loading}
                      onClick={() =>
                        publishPrediction(prediction.id)
                      }
                    >
                      Publish
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      deletePrediction(prediction.id)
                    }
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
      
