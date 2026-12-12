"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");

  useEffect(() => {
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login");
        return;
      }

      setEmail(data.user.email ?? "");
    }

    checkUser();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <main className="container section">
      <div className="market-card">
        <div className="eyebrow">ODDSCOPE MEMBER AREA</div>
        <h1>Dashboard</h1>
        <p>Welcome, {email || "Member"}.</p>

        <h2>Your Account</h2>
        <p>Your ODDSCOPE account is ready.</p>

        <button className="gold-button" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </main>
  );
}
