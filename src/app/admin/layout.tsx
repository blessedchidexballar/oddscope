
import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const links = [
    { name: "Overview & Fixtures", href: "/admin" },
    { name: "Predictions Manager", href: "/admin/predictions" },
    { name: "Results Manager", href: "/admin/results" },
    { name: "AI Analysis", href: "/admin/ai-analysis" },
    { name: "Pricing Manager", href: "/admin/pricing" },
  ];

  return (
    <div>
      <header
        style={{
          background: "#101827",
          borderBottom: "1px solid #c9a54c",
          padding: "18px 16px",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <p
            style={{
              color: "#d5b45b",
              fontWeight: 800,
              letterSpacing: 2,
              margin: "0 0 5px",
            }}
          >
            ODDSCOPE
          </p>

          <h2 style={{ color: "white", margin: "0 0 15px" }}>
            Admin Portal
          </h2>

          <nav style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  color: "#f0d78b",
                  border: "1px solid #8d7338",
                  borderRadius: 8,
                  padding: "10px 13px",
                  textDecoration: "none",
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                {link.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {children}
    </div>
  );
}
