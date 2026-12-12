
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCompletePage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email...");

  useEffect(() => {
    async function completeConfirmation() {
      const code = new URLSearchParams(window.location.search).get("code");

      if (!code) {
        setMessage("Confirmation link is invalid or incomplete.");
        return;
      }

      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        setMessage("Confirmation failed: " + error.message);
        return;
      }

      setMessage("Email confirmed successfully. Opening your dashboard...");

      router.replace("/dashboard");
    }

    completeConfirmation();
  }, [router]);

  return (
    <main style={{
      minHeight: "100vh",
      background: "#080d17",
      color: "#e5bd65",
      display: "grid",
      placeItems: "center",
      padding: 20,
      textAlign: "center"
    }}>
      <div>
        <h1>ODDSCOPE</h1>
        <p>{message}</p>
      </div>
    </main>
  );
}
