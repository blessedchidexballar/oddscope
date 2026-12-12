"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function checkAdmin() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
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

      setEmail(authData.user.email ?? "");
      setChecking(false);
    }

    checkAdmin();
  }, [router]);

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

      <div className="market-grid">
        <article className="market-card">
          <h3>Predictions</h3>
          <p>Manage and publish match predictions.</p>
        </article>

        <article className="market-card">
          <h3>Fixtures</h3>
          <p>Manage upcoming football fixtures.</p>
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

      <button
        className="gold-button"
        style={{ marginTop: 25 }}
        onClick={async () => {
          await supabase.auth.signOut();
          router.push("/login");
        }}
      >
        Sign Out
      </button>
    </main>
  );
}
