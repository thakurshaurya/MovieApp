import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, RotateCcw } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const POSTER = "https://image.tmdb.org/t/p/w185";

export default function TvRecommended() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [tasteAnalysis, setTasteAnalysis] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRecommendations = useCallback(
    async (refresh = false) => {
      setLoading(true);
      setError("");

      let guestTitles = [];
      if (!user) {
        try {
          const raw = localStorage.getItem("vidoraProgress");
          if (raw) {
            guestTitles = Object.values(JSON.parse(raw))
              .map((x) => x.title)
              .filter(Boolean);
          }
        } catch {}
      }

      const url = `/movies/recommendations/ai?count=90${refresh ? "&refresh=true" : ""}`;
      try {
        const res =
          guestTitles.length > 0
            ? await api.post(url, { titles: guestTitles })
            : await api.get(url);
        setTasteAnalysis(res.data?.tasteAnalysis || "");
        setItems(res.data?.recommendations || []);
      } catch {
        setError("Unable to generate AI recommendations right now.");
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadRecommendations(false);
  }, [loadRecommendations]);

  return (
    <div className="tv-page-container">
      <div className="tv-page-header" style={{ marginBottom: 16 }}>
        <div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#38bdf8", marginBottom: 6 }}>
            <Sparkles size={14} /> GROQ AI CURATION
          </div>
          <h1 className="tv-page-title" style={{ margin: 0 }}>Recommended For You</h1>
        </div>
        <button
          type="button"
          className="tv-btn-secondary tv-focusable"
          disabled={loading}
          onClick={() => loadRecommendations(true)}
        >
          <RotateCcw size={16} /> {loading ? "Generating..." : "Refresh AI Picks"}
        </button>
      </div>

      {tasteAnalysis && (
        <p style={{ color: "#94a3b8", fontSize: 14, maxWidth: 740, margin: "0 0 24px" }}>
          {tasteAnalysis}
        </p>
      )}

      {error && <div className="tv-notice">{error}</div>}

      {loading ? (
        <div className="tv-loading">Curating personalized picks with Groq AI...</div>
      ) : items.length === 0 ? (
        <div className="tv-notice">No recommendations available yet. Watch a few titles first!</div>
      ) : (
        <div className="tv-grid">
          {items.map((item) => {
            const type = item.media_type || (item.first_air_date ? "tv" : "movie");
            const label = item.title || item.name || "Untitled";
            const year = (item.release_date || item.first_air_date || "").slice(0, 4);
            return (
              <Link key={`${type}-${item.id}`} to={`/title/${type}/${item.id}`} className="tv-card tv-focusable">
                {item.poster_path ? (
                  <img src={`${POSTER}${item.poster_path}`} alt={label} className="tv-card-poster" loading="lazy" />
                ) : (
                  <div className="tv-card-poster" style={{ display: "grid", placeItems: "center", fontSize: 12, color: "#64748b" }}>
                    ANTARCTIC
                  </div>
                )}
                <div className="tv-card-info">
                  <h3 className="tv-card-title">{label}</h3>
                  <span className="tv-card-sub">{year || (type === "tv" ? "Series" : "Movie")}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
