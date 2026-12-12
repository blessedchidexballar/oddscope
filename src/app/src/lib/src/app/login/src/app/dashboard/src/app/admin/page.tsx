
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verifyAdmin() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        window.location.href = "/login";
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role !== "admin") {
        window.location.href = "/dashboard";
        return;
      }

      setAuthorized(true);
      setLoading(false);
    }

    verifyAdmin();
  }, []);

  if (loading) {
    return <main className="container section">Checking administrator access...</main>;
  }

  if (!authorized) return null;

  return (
    <main className="container" style={{ padding: "35px 0" }}>
      <header className="navbar">
        <a href="/" className="logo">
          ODDS<span>COPE</span>
        </a>
        <span className="eyebrow">ADMIN CONTROL PANEL</span>
      </header>

      <section className="section">
        <div className="eyebrow">ADMINISTRATION</div>
        <h1>Dashboard Overview</h1>
        <p style={{ color: "var(--muted)" }}>
          Manage your sports intelligence platform.
        </p>
      </section>

      <div className="market-grid">
        <article className="market-card">
          <h3>Predictions</h3>
          <p>Manage and publish match predictions.</p>
          <a href="/admin/predictions" style={{ color: "var(--gold)" }}>
            Manage →
          </a>
        </article>

        <article className="market-card">
          <h3>Results</h3>
          <p>Record and settle completed predictions.</p>
        </article>

        <article className="market-card">
          <h3>Members</h3>
          <p>Monitor registered platform members.</p>
        </article>

        <article className="market-card">
          <h3>AI Analysis</h3>
          <p>Review analytical reports before publishing.</p>
        </article>
      </div>
    </main>
  );
        }
