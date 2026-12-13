
                  {prediction.rationale && (
                    <div style={{ marginTop: 17 }}>
                      <p
                        style={{
                          color: "#e5bd65",
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        ANALYSIS
                      </p>

                      <p
                        style={{
                          color: "#b4becc",
                          fontSize: 13,
                          lineHeight: 1.7,
                        }}
                      >
                        {prediction.rationale}
                      </p>
                    </div>
                  )}

                  {prediction.risk_note && (
                    <div style={{ marginTop: 15 }}>
                      <p
                        style={{
                          color: "#e5bd65",
                          fontSize: 11,
                          fontWeight: 800,
                        }}
                      >
                        RISK NOTE
                      </p>

                      <p
                        style={{
                          color: "#b4becc",
                          fontSize: 13,
                          lineHeight: 1.7,
                        }}
                      >
                        {prediction.risk_note}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
