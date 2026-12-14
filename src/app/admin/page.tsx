
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Fixture = {
  id: string;
  competition: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
};

export default function AdminPage() {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [competition, setCompetition] = useState("");
  const [homeTeam, setHomeTeam] = useState("");
  const [awayTeam, setAwayTeam] = useState("");
  const [kickoff, setKickoff] = useState("");

  async function loadFixtures() {
    const { data, error } = await supabase
      .from("fixtures")
      .select("*")
      .order("kickoff_at", { ascending: true });

    if (error) {
      setMessage("Could not load fixtures: " + error.message);
      return;
    }

    setFixtures(data ?? []);
  }

  useEffect(() => {
    async function checkAdmin() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage("Please sign in to continue.");
        setChecking(false);
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .single();

      if (profileError || profile?.role !== "admin") {
        setMessage("Admin access denied.");
        setChecking(false);
        return;
      }

      setEmail(authData.user.email ?? "");
      setChecking(false);
      await loadFixtures();
    }

    checkAdmin();
  }, []);

  async function addFixture(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { error } = await supabase.from("fixtures").insert({
      sport: "Football",
      competition,
      home_team: homeTeam,
      away_team: awayTeam,
      kickoff_at: new Date(kickoff).toISOString(),
      status: "scheduled",
      source: "Admin",
    });

    setLoading(false);

    if (error) {
      setMessage("Could not add fixture: " + error.message);
      return;
    }

    setCompetition("");
    setHomeTeam("");
    setAwayTeam("");
    setKickoff("");
    setMessage("Fixture added successfully.");
    await loadFixtures();
  }

  async function updateFixture(
    id: string,
    updates: Partial<Fixture>
  ) {
    setMessage("");

    const { error } = await supabase
      .from("fixtures")
      .update(updates)
      .eq("id", id);

    if (error) {
      setMessage("Update failed: " + error.message);
      return;
    }

    setMessage("Fixture updated successfully.");
    await loadFixtures();
  }

  async function deleteFixture(id: string) {
    if (!window.confirm("Are you sure you want to delete this fixture?")) {
      return;
    }

    const { error } = await supabase
      .from("fixtures")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Delete failed: " + error.message);
      return;
    }

    setMessage("Fixture deleted.");
    await loadFixtures();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (checking) {
    return (
      <main className="container section">
        <p>Checking administrator access...</p>
      </main>
    );
  }

  const cardStyle = {
    display: "block",
    textDecoration: "none",
    color: "inherit",
    cursor: "pointer",
  };

  return (
    <main className="container section">
      <div className="eyebrow">ODDSCOPE CONTROL CENTER</div>
      <h1>Admin Dashboard</h1>
      <p>Administrator: {email}</p>

      {message && (
        <p style={{ marginTop: 15 }}>
          {message}
        </p>
      )}

      <h2 style={{ marginTop: 30 }}>Management Centre</h2>

      <div className="market-grid">
        <Link href="#fixture-management" style={cardStyle}>
          <article className="market-card">
            <h3>Fixtures Manager</h3>
            <p>{fixtures.length} fixtures in the database.</p>
            <strong>Manage Fixtures →</strong>
          </article>
        </Link>

        <Link href="/admin/predictions" style={cardStyle}>
          <article className="market-card">
            <h3>Predictions Manager</h3>
            <p>Create, edit and publish match predictions.</p>
            <strong>Open Predictions →</strong>
          </article>
        </Link>

        <Link href="/admin/pricing" style={cardStyle}>
          <article className="market-card">
            <h3>Pricing Manager</h3>
            <p>Manage subscription plans and prices.</p>
            <strong>Manage Pricing →</strong>
          </article>
        </Link>

        <Link href="/admin/results" style={cardStyle}>
          <article className="market-card">
            <h3>Results Manager</h3>
            <p>Track settled predictions and performance.</p>
            <strong>Manage Results →</strong>
          </article>
        </Link>

        <Link href="/admin/ai-analysis" style={cardStyle}>
          <article className="market-card">
            <h3>AI Analysis</h3>
            <p>Review analytical reports from AI providers.</p>
            <strong>Open AI Analysis →</strong>
          </article>
        </Link>
      </div>

      <section
        id="fixture-management"
        className="section"
        style={{ scrollMarginTop: 25 }}
      >
        <div className="eyebrow">FIXTURE MANAGEMENT</div>
        <h2>Add a Football Match</h2>

        <form onSubmit={addFixture} className="market-card">
          <label>Competition / League</label>
          <input
            value={competition}
            onChange={(e) => setCompetition(e.target.value)}
            placeholder="e.g. Premier League"
            required
            style={{ width: "100%", padding: 12, margin: "8px 0 18px" }}
          />

          <label>Home Team</label>
          <input
            value={homeTeam}
            onChange={(e) => setHomeTeam(e.target.value)}
            placeholder="Home team"
            required
            style={{ width: "100%", padding: 12, margin: "8px 0 18px" }}
          />

          <label>Away Team</label>
          <input
            value={awayTeam}
            onChange={(e) => setAwayTeam(e.target.value)}
            placeholder="Away team"
            required
            style={{ width: "100%", padding: 12, margin: "8px 0 18px" }}
          />

          <label>Kick-off Date and Time</label>
          <input
            type="datetime-local"
            value={kickoff}
            onChange={(e) => setKickoff(e.target.value)}
            required
            style={{ width: "100%", padding: 12, margin: "8px 0 18px" }}
          />

          <button className="gold-button" type="submit" disabled={loading}>
            {loading ? "Adding..." : "Add Fixture"}
          </button>
        </form>

        <h2 style={{ marginTop: 35 }}>Existing Fixtures</h2>

        {fixtures.length === 0 && (
          <p>No fixtures have been added yet.</p>
        )}

        <div className="market-grid">
          {fixtures.map((fixture) => (
            <article className="market-card" key={fixture.id}>
              <div className="eyebrow">{fixture.competition}</div>

              <h3>
                {fixture.home_team} vs {fixture.away_team}
              </h3>

              <p>{new Date(fixture.kickoff_at).toLocaleString()}</p>
              <p>Status: {fixture.status}</p>

              <label>Match Status</label>
              <select
                value={fixture.status}
                onChange={(e) =>
                  updateFixture(fixture.id, { status: e.target.value })
                }
                style={{ width: "100%", padding: 10, margin: "8px 0 15px" }}
              >
                <option value="scheduled">Scheduled</option>
                <option value="live">Live</option>
                <option value="finished">Finished</option>
                <option value="postponed">Postponed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <label>Home Score</label>
              <input
                type="number"
                min="0"
                defaultValue={fixture.home_score ?? ""}
                onBlur={(e) => {
                  const value = e.target.value;
                  if (value !== "") {
                    updateFixture(fixture.id, {
                      home_score: Number(value),
                    });
                  }
                }}
                style={{ width: "100%", padding: 10, margin: "8px 0 15px" }}
              />

              <label>Away Score</label>
              <input
                type="number"
                min="0"
                defaultValue={fixture.away_score ?? ""}
                onBlur={(e) => {
                  const value = e.target.value;
                  if (value !== "") {
                    updateFixture(fixture.id, {
                      away_score: Number(value),
                    });
                  }
                }}
                style={{ width: "100%", padding: 10, margin: "8px 0 15px" }}
              />

              <button
                type="button"
                className="gold-button"
                onClick={() => deleteFixture(fixture.id)}
              >
                Delete Fixture
              </button>
            </article>
          ))}
        </div>
      </section>

      <button
        className="gold-button"
        style={{ marginTop: 30 }}
        onClick={handleLogout}
      >
        Sign Out
      </button>
    </main>
  );
}
