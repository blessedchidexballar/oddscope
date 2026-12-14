
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Analysis = {
  id: string;
  fixture_id: string;
  provider: string;
  model_name: string;
  market: string;
  suggested_selection: string;
  estimated_probability: number | null;
  confidence: number | null;
  reasoning_summary: string | null;
  raw_response: unknown;
  input_tokens: number | null;
  output_tokens: number | null;
  estimated_cost_usd: number | null;
  created_at: string;
};

type Fixture = {
  id: string;
  competition: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
};

type AnalysisRow = Analysis & {
  fixture: Fixture | null;
};

type ConnectionResult = {
  connected?: boolean;
  provider?: string;
  message?: string;
  error?: string;
};

export default function AIAnalysisManager() {
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);

  const [connectionMessage, setConnectionMessage] = useState("");
  const [connectionSuccess, setConnectionSuccess] = useState(false);

  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [message, setMessage] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");

  const loadAnalyses = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("ai_analyses")
        .select(`
          id,
          fixture_id,
          provider,
          model_name,
          market,
          suggested_selection,
          estimated_probability,
          confidence,
          reasoning_summary,
          raw_response,
          input_tokens,
          output_tokens,
          estimated_cost_usd,
          created_at
        `)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage("Could not load AI analyses: " + error.message);
        return;
      }

      const records = (data ?? []) as Analysis[];

      const fixtureIds = [
        ...new Set(records.map((item) => item.fixture_id)),
      ];

      let fixtures: Fixture[] = [];

      if (fixtureIds.length > 0) {
        const { data: fixtureData, error: fixtureError } =
          await supabase
            .from("fixtures")
            .select(
              "id, competition, home_team, away_team, kickoff_at"
            )
            .in("id", fixtureIds);

        if (fixtureError) {
          setMessage(
            "Analyses loaded, but fixture details failed: " +
              fixtureError.message
          );
        } else {
          fixtures = fixtureData ?? [];
        }
      }

      const combined = records.map((analysis) => ({
        ...analysis,
        fixture:
          fixtures.find(
            (fixture) => fixture.id === analysis.fixture_id
          ) ?? null,
      }));

      setAnalyses(combined);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unexpected error loading analyses."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function checkAdmin() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          setMessage("Please sign in to access AI Analysis Manager.");
          return;
        }

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .single();

        if (error || profile?.role !== "admin") {
          setMessage("Administrator access required.");
          return;
        }

        await loadAnalyses();
      } catch {
        setMessage("Could not verify administrator access.");
      } finally {
        setChecking(false);
      }
    }

    checkAdmin();
  }, [loadAnalyses]);

  async function testOpenAIConnection() {
    setTestingConnection(true);
    setConnectionMessage("Connecting to OpenAI...");
    setConnectionSuccess(false);

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      20000
    );

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        throw new Error(
          "Your session has expired. Please sign in again."
        );
      }

      const response = await fetch("/api/ai/openai-status", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
        cache: "no-store",
        signal: controller.signal,
      });

      const responseText = await response.text();

      let result: ConnectionResult;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Unexpected server response. Status: ${response.status}`
        );
      }

      if (!response.ok || !result.connected) {
        throw new Error(
          result.error ||
            result.message ||
            `OpenAI connection failed. Status: ${response.status}`
        );
      }

      setConnectionSuccess(true);
      setConnectionMessage(
        result.message ||
          "OpenAI API authentication successful."
      );
    } catch (error) {
      setConnectionSuccess(false);

      setConnectionMessage(
        error instanceof Error
          ? error.name === "AbortError"
            ? "Connection timed out. Please try again."
            : error.message
          : "An unexpected connection error occurred."
      );
    } finally {
      clearTimeout(timeout);
      setTestingConnection(false);
    }
  }

  const providers = [
    ...new Set(analyses.map((item) => item.provider)),
  ];

  const filteredAnalyses =
    providerFilter === "all"
      ? analyses
      : analyses.filter(
          (item) => item.provider === providerFilter
        );

  const averageConfidence =
    analyses.length > 0
      ? analyses.reduce(
          (total, item) =>
            total + Number(item.confidence ?? 0),
          0
        ) / analyses.length
      : 0;

  const totalCost = analyses.reduce(
    (total, item) =>
      total + Number(item.estimated_cost_usd ?? 0),
    0
  );

  if (checking) {
    return (
      <main className="container section">
        <p>Checking administrator access...</p>
      </main>
    );
  }

  return (
    <main className="container section">
      <div className="eyebrow">
        ODDSCOPE CONTROL CENTER
      </div>

      <h1>AI Analysis Manager</h1>

      <p>
        Review match analysis, AI providers, model performance
        information and estimated API costs.
      </p>

      {message && (
        <p style={{ margin: "15px 0", color: "#d5b45b" }}>
          {message}
        </p>
      )}

      <section
        className="market-card"
        style={{ marginTop: 25 }}
      >
        <div className="eyebrow">
          AI PROVIDER CONNECTION
        </div>

        <h2>OpenAI</h2>

        <p>
          Connection test: OpenAI API authentication
        </p>

        <button
          type="button"
          className="gold-button"
          onClick={testOpenAIConnection}
          disabled={testingConnection}
        >
          {testingConnection
            ? "Testing Connection..."
            : "Test OpenAI Connection"}
        </button>

        {connectionMessage && (
          <p
            role="status"
            aria-live="polite"
            style={{
              marginTop: 15,
              color: connectionSuccess
                ? "#16a34a"
                : "#d5b45b",
              fontWeight: 600,
              overflowWrap: "anywhere",
            }}
          >
            {connectionMessage}
          </p>
        )}
      </section>

      <div
        className="market-grid"
        style={{ marginTop: 25 }}
      >
        <article className="market-card">
          <h3>Total Analyses</h3>
          <p>{analyses.length}</p>
        </article>

        <article className="market-card">
          <h3>AI Providers</h3>
          <p>{providers.length}</p>
        </article>

        <article className="market-card">
          <h3>Average Confidence</h3>
          <p>{averageConfidence.toFixed(1)}%</p>
        </article>

        <article className="market-card">
          <h3>Recorded AI Cost</h3>
          <p>${totalCost.toFixed(4)}</p>
        </article>
      </div>

      <section className="section">
        <h2>Analysis Records</h2>

        <label htmlFor="provider-filter">
          Filter by AI Provider
        </label>

        <select
          id="provider-filter"
          value={providerFilter}
          onChange={(e) =>
            setProviderFilter(e.target.value)
          }
          style={{
            width: "100%",
            padding: 12,
            margin: "8px 0 20px",
          }}
        >
          <option value="all">All Providers</option>

          {providers.map((provider) => (
            <option key={provider} value={provider}>
              {provider}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="gold-button"
          onClick={loadAnalyses}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Analyses"}
        </button>

        {filteredAnalyses.length === 0 && !loading && (
          <p style={{ marginTop: 20 }}>
            No AI analysis records found.
          </p>
        )}

        <div
          className="market-grid"
          style={{ marginTop: 20 }}
        >
          {filteredAnalyses.map((analysis) => (
            <article
              className="market-card"
              key={analysis.id}
            >
              <div className="eyebrow">
                {analysis.provider}
              </div>

              <h3>{analysis.model_name}</h3>

              <p>
                <strong>Match:</strong>{" "}
                {analysis.fixture
                  ? `${analysis.fixture.home_team} vs ${analysis.fixture.away_team}`
                  : "Fixture details unavailable"}
              </p>

              {analysis.fixture && (
                <p>{analysis.fixture.competition}</p>
              )}

              <p>
                <strong>Market:</strong>{" "}
                {analysis.market}
              </p>

              <p>
                <strong>Suggested Selection:</strong>{" "}
                {analysis.suggested_selection}
              </p>

              <p>
                <strong>Estimated Probability:</strong>{" "}
                {analysis.estimated_probability ?? "Not provided"}%
              </p>

              <p>
                <strong>Confidence:</strong>{" "}
                {analysis.confidence ?? "Not provided"}%
              </p>

              <div style={{ marginTop: 15 }}>
                <strong>Reasoning Summary</strong>
                <p>
                  {analysis.reasoning_summary ||
                    "No reasoning summary provided."}
                </p>
              </div>

              <p>
                <strong>Input Tokens:</strong>{" "}
                {analysis.input_tokens ?? "N/A"}
              </p>

              <p>
                <strong>Output Tokens:</strong>{" "}
                {analysis.output_tokens ?? "N/A"}
              </p>

              <p>
                <strong>Estimated Cost:</strong>{" "}
                $
                {Number(
                  analysis.estimated_cost_usd ?? 0
                ).toFixed(6)}
              </p>

              <p>
                <strong>Created:</strong>{" "}
                {new Date(
                  analysis.created_at
                ).toLocaleString()}
              </p>

              <details style={{ marginTop: 15 }}>
                <summary style={{ cursor: "pointer" }}>
                  View Raw AI Response
                </summary>

                <pre
                  style={{
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                    fontSize: 12,
                    marginTop: 12,
                  }}
                >
                  {JSON.stringify(
                    analysis.raw_response,
                    null,
                    2
                  )}
                </pre>
              </details>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
               
