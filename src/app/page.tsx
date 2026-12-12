
const markets = [
  {
    number: "01",
    name: "Single Tips",
    description: "Individual match selections with detailed analysis.",
  },
  {
    number: "02",
    name: "Accumulator",
    description: "Multiple selections combined into one ticket.",
  },
  {
    number: "03",
    name: "Over / Under",
    description: "Goal-based market analysis and predictions.",
  },
  {
    number: "04",
    name: "Daily 2 Odds",
    description: "Daily selections targeting combined odds of 2.00.",
  },
  {
    number: "05",
    name: "Daily 5 Odds",
    description: "Daily selections targeting combined odds of 5.00.",
  },
  {
    number: "06",
    name: "Correct Score",
    description: "Detailed analysis of possible match scores.",
  },
];

export default function Home() {
  return (
    <main>
      <header className="container navbar">
        <a href="/" className="logo">
          ODDS<span>COPE</span>
        </a>

        <nav className="nav-links">
          <a href="#markets">Predictions</a>
          <a href="#intelligence">AI Intelligence</a>
          <a href="#about">About</a>
        </nav>

        <a href="/login" className="gold-button">
          Sign In
        </a>
      </header>

      <section className="hero">
        <div className="container">
          <div className="eyebrow">
            SPORTS INTELLIGENCE PLATFORM
          </div>

          <h1>
            SEE BEYOND
            <br />
            THE <span>ODDS.</span>
          </h1>

          <p>
            Smarter sports analysis. Multiple AI perspectives.
            Clearer insights. Discover a more intelligent way
            to approach football predictions.
          </p>

          <div style={{ marginTop: 30 }}>
            <a href="/predictions" className="gold-button">
              Explore Predictions →
            </a>
          </div>
        </div>
      </section>

      <section className="section container" id="markets">
        <div className="section-heading">
          <div className="eyebrow">OUR MARKETS</div>
          <h2>Prediction Categories</h2>
          <p>Explore our different prediction markets.</p>
        </div>

        <div className="market-grid">
          {markets.map((market) => (
            <article className="market-card" key={market.number}>
              <div className="eyebrow">{market.number}</div>
              <h3>{market.name}</h3>
              <p>{market.description}</p>
              <span style={{ color: "var(--gold)" }}>
                Explore →
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="section container" id="intelligence">
        <div className="section-heading">
          <div className="eyebrow">INTELLIGENCE ENGINE</div>
          <h2>Analysis Beyond One Opinion.</h2>
          <p>
            Our planned intelligence system brings together
            multiple analytical perspectives to examine
            fixtures, form, statistics and market conditions.
          </p>
        </div>
      </section>

      <section className="section container" id="about">
        <div className="market-card">
          <div className="eyebrow">THE ODDSCOPE STANDARD</div>
          <h2>Insight. Discipline. Transparency.</h2>
          <p>
            No guaranteed wins. No fabricated records.
            Every published prediction should be tracked
            and evaluated honestly.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          © 2026 ODDSCOPE. SPORTS INTELLIGENCE.
          <p>Predictions involve risk. Bet responsibly.</p>
        </div>
      </footer>
    </main>
  );
      }
