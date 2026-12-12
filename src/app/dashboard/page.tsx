
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [predictionCount, setPredictionCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        router.replace("/login");
        return;
      }

      const user = userData.user;
      setEmail(user.email ?? "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      setIsAdmin(profile?.role === "admin");

      const { count } = await supabase
        .from("predictions")
        .select("id", { count: "exact", head: true })
        .eq("status", "published");

      setPredictionCount(count ?? 0);
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function handleLogout() {
    setSigningOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setSigningOut(false);
      alert(error.message);
      return;
    }

    router.replace("/login");
  }

  const cardStyle = {
    background: "linear-gradient(145deg, #142033, #0d1725)",
    border: "1px solid #2b3b53",
    borderRadius: 13,
    padding: 22,
  };

  return (
    <main style={{
      minHeight: "100vh",
      background: "#080d17",
      color: "#f4f5f7",
      padding: "30px 16px 60px"
    }}>
      <div style={{ maxWidth: 1000, margin: "auto" }}>

        <header style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 15,
          borderBottom: "1px solid #253044",
          paddingBottom: 22
        }}>
          <div>
            <div style={{
              color: "#d9ae52",
              fontWeight: 900,
              letterSpacing: 4,
              fontSize: 21
            }}>
              ODDSCOPE
            </div>
            <div style={{
              color: "#8490a3",
              fontSize: 10,
              letterSpacing: 3,
              marginTop: 5
            }}>
              SEE BEYOND THE ODDS
            </div>
          </div>

          <button
            onClick={handleLogout}
            disabled={signingOut}
            style={{
              background: "#182438",
              color: "#e5bd65",
              border: "1px solid #4b4028",
              padding: "11px 17px",
              borderRadius: 7,
              cursor: "pointer"
            }}
          >
            {signingOut ? "Signing out..." : "Sign Out"}
          </button>
        </header>

        {loading ? (
          <div style={{
            padding: 60,
            textAlign: "center",
            color: "#d9ae52"
          }}>
            Loading your dashboard...
          </div>
        ) : (
          <>
            <section style={{ padding: "42px 0 30px" }}>
              <div style={{
                color: "#d9ae52",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 3
              }}>
                MEMBER AREA
              </div>

              <h1 style={{
                fontSize: "clamp(28px, 5vw, 42px)",
                margin: "12px 0"
              }}>
                Welcome Back
              </h1>

              <p style={{
                color: "#9aa5b5",
                fontSize: 14,
                lineHeight: 1.7
              }}>
                Your ODDSCOPE sports intelligence dashboard.
              </p>

              <p style={{
                color: "#e5bd65",
                fontSize: 13,
                overflowWrap: "anywhere"
              }}>
                {email}
              </p>
            </section>

            <section style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
              marginBottom: 30
            }}>
              <div style={cardStyle}>
                <p style={{
                  color: "#8795a9",
                  fontSize: 11,
                  letterSpacing: 1
                }}>
                  AVAILABLE PREDICTIONS
                </p>

                <div style={{
                  color: "#e5bd65",
                  fontSize: 38,
                  fontWeight: 800
                }}>
                  {predictionCount}
                </div>

                <p style={{
                  color: "#9aa5b5",
                  fontSize: 12
                }}>
                  Currently published tips
                </p>
              </div>

              <div style={cardStyle}>
                <p style={{
                  color: "#8795a9",
                  fontSize: 11,
                  letterSpacing: 1
                }}>
                  ACCOUNT STATUS
                </p>

                <div style={{
                  color: "#78d6a2",
                  fontSize: 25,
                  fontWeight: 800,
                  marginTop: 10
                }}>
                  ACTIVE
                </div>

                <p style={{
                  color: "#9aa5b5",
                  fontSize: 12
                }}>
                  Your account is signed in
                </p>
              </div>
            </section>

            <section style={{ marginBottom: 30 }}>
              <h2 style={{ fontSize: 21, marginBottom: 17 }}>
                Quick Access
              </h2>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 15
              }}>
                <Link href="/predictions" style={{
                  ...cardStyle,
                  textDecoration: "none",
                  display: "block"
                }}>
                  <div style={{
                    color: "#e5bd65",
                    fontSize: 27,
                    marginBottom: 12
                  }}>
                    ↗
                  </div>

                  <h3 style={{
                    color: "#f4f5f7",
                    margin: "0 0 9px"
                  }}>
                    Premium Predictions
                  </h3>

                  <p style={{
                    color: "#9aa5b5",
                    fontSize: 13,
                    lineHeight: 1.6
                  }}>
                    View published football tips, odds and match analysis.
                  </p>

                  <span style={{
                    color: "#e5bd65",
                    fontSize: 12,
                    fontWeight: 800
                  }}>
                    VIEW PREDICTIONS →
                  </span>
                </Link>

                <Link href="/predictions" style={{
                  ...cardStyle,
                  textDecoration: "none",
                  display: "block"
                }}>
                  <div style={{
                    color: "#e5bd65",
                    fontSize: 27,
                    marginBottom: 12
                  }}>
                    ◈
                  </div>

                  <h3 style={{
                    color: "#f4f5f7",
                    margin: "0 0 9px"
                  }}>
                    Prediction Categories
                  </h3>

                  <p style={{
                    color: "#9aa5b5",
                    fontSize: 13,
                    lineHeight: 1.6
                  }}>
                    Explore single tips, accumulators, over/under and more.
                  </p>

                  <span style={{
                    color: "#e5bd65",
                    fontSize: 12,
                    fontWeight: 800
                  }}>
                    EXPLORE MARKETS →
                  </span>
                </Link>

                {isAdmin && (
                  <Link href="/admin" style={{
                    ...cardStyle,
                    textDecoration: "none",
                    display: "block"
                  }}>
                    <div style={{
                      color: "#e5bd65",
                      fontSize: 27,
                      marginBottom: 12
                    }}>
                      ⚙
                    </div>

                    <h3 style={{
                      color: "#f4f5f7",
                      margin: "0 0 9px"
                    }}>
                      Admin Dashboard
                    </h3>

                    <p style={{
                      color: "#9aa5b5",
                      fontSize: 13,
                      lineHeight: 1.6
                    }}>
                      Manage fixtures and published predictions.
                    </p>

                    <span style={{
                      color: "#e5bd65",
                      fontSize: 12,
                      fontWeight: 800
                    }}>
                      OPEN ADMIN →
                    </span>
                  </Link>
                )}
              </div>
            </section>

            <section style={{
              ...cardStyle,
              marginBottom: 35
            }}>
              <h2 style={{
                color: "#e5bd65",
                fontSize: 17
              }}>
                Your Account
              </h2>

              <p style={{
                color: "#9aa5b5",
                fontSize: 13
              }}>
                Signed-in email: {email}
              </p>

              <p style={{
                color: "#9aa5b5",
                fontSize: 13
              }}>
                Account type: {isAdmin ? "Administrator" : "Member"}
              </p>
            </section>
          </>
        )}

        <footer style={{
          borderTop: "1px solid #253044",
          paddingTop: 20,
          textAlign: "center",
          color: "#718096",
          fontSize: 11,
          lineHeight: 1.8
        }}>
          ODDSCOPE · SPORTS INTELLIGENCE
          <br />
          Predictions involve risk. No outcome is guaranteed.
        </footer>

      </div>
    </main>
  );
}
