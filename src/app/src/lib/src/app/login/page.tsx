
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setMessage("Registration successful. Check your email if confirmation is required.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        window.location.href = "/dashboard";
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container" style={{ padding: "70px 0", maxWidth: 480 }}>
      <a href="/" className="logo">
        ODDS<span style={{ color: "var(--gold)" }}>COPE</span>
      </a>

      <section className="market-card" style={{ marginTop: 35 }}>
        <div className="eyebrow">SPORTS INTELLIGENCE</div>
        <h1>{mode === "login" ? "Welcome Back" : "Create Account"}</h1>
        <p style={{ color: "var(--muted)" }}>
          {mode === "login"
            ? "Sign in to access your ODDSCOPE account."
            : "Join ODDSCOPE and explore sports intelligence."}
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={fieldStyle}
          />

          <label>Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            style={fieldStyle}
          />

          <button className="gold-button" disabled={loading} style={{ width: "100%", marginTop: 20 }}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        {message && (
          <p style={{ color: "var(--gold)", marginTop: 18 }}>
            {message}
          </p>
        )}

        <p style={{ marginTop: 25, color: "var(--muted)" }}>
          {mode === "login" ? "New to ODDSCOPE?" : "Already have an account?"}
          {" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setMessage("");
            }}
            style={{ background: "none", border: 0, color: "var(--gold)" }}
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </p>
      </section>
    </main>
  );
}

const fieldStyle = {
  display: "block",
  width: "100%",
  padding: 14,
  margin: "10px 0 20px",
  background: "#080d18",
  color: "#fff",
  border: "1px solid #263247",
  borderRadius: 7,
};
                                         
