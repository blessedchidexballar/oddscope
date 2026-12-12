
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
        setMessage(
          "Login check failed: " +
          (authError?.message ?? "No signed-in user")
        );
        setChecking(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();

      if (profileError) {
        setMessage("Profile check failed: " + profileError.message);
        setChecking(false);
        return;
      }

      if (profile?.role !== "admin") {
        setMessage(
          "Admin access denied. Detected role: " +
          (profile?.role ?? "none")
        );
        setChecking(false);
        return;
      }

      setEmail(authData.user.email ?? "");
      setChecking(false);
      await loadFixtures();
    }

    checkAdmin();
  }, [router]);

  async function addFixture(e: React.FormEvent<HTMLFormElement>) {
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

  return (
    <main className="container section">
      <div className="eyebrow">ODDSCOPE CONTROL CENTER</div>
      <h1>Admin Dashboard</h1>
      <p>Administrator: {email}</p>

      {message && (
        <p style={{ marginTop: 15, color: "#ff7777" }}>
          {message}
        </p>
      )}

      <div className="market-grid">
        <article className="market-card">
          <h3>Fixtures</h3>
          <p>{fixtures.length} fixtures in the database.</p>
        </article>

        <article className="market-card">
          <h3>Predictions</h3>
          <p>Manage and publish match predictions.</p>
        </article>

        <article className="market-card">
          <h3>Results</h3>
          <p>Track settled predictions and performance.</p>
        </article>

        <article className="market-card">
          <h3>AI Analysis</h3>
          <p>Review analytical reports from AI providers.</p>
        </article>
      </div>

      <section className="section">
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

        {fixtures.length === 0 && <p>No fixtures have been added yet.</p>}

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
  
