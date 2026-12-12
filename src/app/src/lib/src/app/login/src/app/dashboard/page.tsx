
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        window.location.href = "/login";
        return;
      }

      setEmail(data.user.email ?? "");
    }

    checkUser();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  const categories = [
    "Single Tips",
    "Accumulator",
    "Over / Under",
    "Daily 2 Odds",
    "Daily 5 Odds",
    "Correct Score",
  ];

  return (
    <main className="container" style={{ padding: "35px 0" }}>
      <header className="navbar">
        <a href="/" className="logo">
          ODDS<span>COPE</span>
        </a>

        <button className="gold-button" onClick={logout}>
          Sign Out
        </button>
      </header>

      <section className="section">
        <div className="eyebrow">MEMBER DASHBOARD</div>
        <h1>Welcome to ODDSCOPE</h1>
        <p style={{ color: "var(--muted)" }}>
          Signed in as {email}
        </p>
      </section>

      <section className="section">
        <h2>Your Prediction Markets</h2>

        <div className="market-grid">
          {categories.map((category) => (
            <article className="market-card" key={category}>
              <h3>{category}</h3>
              <p>Explore available sports predictions.</p>
              <a href="/predictions" style={{ color: "var(--gold)" }}>
                View predictions →
              </a>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
