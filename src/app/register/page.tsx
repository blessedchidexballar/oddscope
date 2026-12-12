
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setSuccess(false);

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          full_name: fullName.trim(),
        },
      },
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    if (data.session) {
      setSuccess(true);
      setMessage("Your account has been created successfully.");
      router.push("/dashboard");
      return;
    }

    setSuccess(true);
    setMessage(
      "Registration successful! Check your email for a confirmation link before signing in."
    );
  }

  const inputStyle = {
    width: "100%",
    padding: 14,
    marginTop: 8,
    marginBottom: 18,
    background: "#091321",
    border: "1px solid #34435b",
    borderRadius: 7,
    color: "#ffffff",
    boxSizing: "border-box" as const,
    outline: "none",
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#080d17",
      color: "#f4f5f7",
      padding: "35px 16px",
    }}>
      <div style={{
        maxWidth: 460,
        margin: "auto",
      }}>
        <header style={{ textAlign: "center", marginBottom: 30 }}>
          <Link href="/" style={{
            color: "#d9ae52",
            fontSize: 25,
            fontWeight: 900,
            letterSpacing: 4,
            textDecoration: "none",
          }}>
            ODDSCOPE
          </Link>

          <p style={{
            color: "#8490a3",
            fontSize: 10,
            letterSpacing: 3,
          }}>
            SEE BEYOND THE ODDS
          </p>
        </header>

        <section style={{
          background: "linear-gradient(145deg, #142033, #0d1725)",
          border: "1px solid #2b3b53",
          borderRadius: 14,
          padding: 25,
        }}>
          <div style={{
            color: "#d9ae52",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 3,
          }}>
            JOIN ODDSCOPE
          </div>

          <h1 style={{ fontSize: 30, marginBottom: 8 }}>
            Create Account
          </h1>

          <p style={{
            color: "#9aa5b5",
            fontSize: 13,
            lineHeight: 1.6,
            marginBottom: 25,
          }}>
            Create your account to access our sports intelligence platform.
          </p>

          <form onSubmit={handleRegister}>
            <label>Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              required
              style={inputStyle}
            />

            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              style={inputStyle}
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              required
              style={inputStyle}
            />

            <label>Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Enter password again"
              minLength={8}
              required
              style={inputStyle}
            />

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: 15,
                background: "#d9ae52",
                color: "#111827",
                border: 0,
                borderRadius: 7,
                fontWeight: 900,
                cursor: "pointer",
                marginTop: 5,
              }}
            >
              {loading ? "Creating Account..." : "CREATE ACCOUNT"}
            </button>
          </form>

          {message && (
            <p style={{
              color: success ? "#78d6a2" : "#ff9999",
              background: "#091321",
              padding: 13,
              borderRadius: 7,
              fontSize: 13,
              lineHeight: 1.6,
              marginTop: 18,
            }}>
              {message}
            </p>
          )}

          <p style={{
            color: "#9aa5b5",
            textAlign: "center",
            fontSize: 13,
            marginTop: 25,
          }}>
            Already have an account?{" "}
            <Link href="/login" style={{
              color: "#e5bd65",
              fontWeight: 800,
              textDecoration: "none",
            }}>
              Sign In
            </Link>
          </p>
        </section>

        <p style={{
          textAlign: "center",
          color: "#718096",
          fontSize: 11,
          marginTop: 25,
        }}>
          ODDSCOPE · SPORTS INTELLIGENCE
        </p>
      </div>
    </main>
  );
}
