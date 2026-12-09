import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, RotateCcw } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const POSTER = "https://image.tmdb.org/t/p/w342";

export default function MobileRecommended() {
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
    <div className="m-page">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
        <div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: "#38bdf8", marginBottom: 4 }}>
            <Sparkles size={13} /> GROQ AI CURATION
          </div>
          <h1 className="m-page-title" style={{ margin: 0 }}>Recommended For You</h1>
        </div>
        <button
          type="button"
          className="m-btn-list"
          style={{ padding: "8px 12px", fontSize: 12, flexShrink: 0 }}
          disabled={loading}
          onClick={() => loadRecommendations(true)}
        >
          <RotateCcw size={14} /> {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {tasteAnalysis && (
        <p style={{ fontSize: 13, color: "#94a3b8", margin: "0 0 16px", lineHeight: 1.45 }}>
          {tasteAnalysis}
        </p>
      )}

      {error && <div style={{ color: "#f87171", marginBottom: 12, fontSize: 13 }}>{error}</div>}

      {loading ? (
        <div className="m-loading">Curating personalized picks...</div>
      ) : items.length === 0 ? (
        <div className="m-loading">No recommendations yet. Watch a few titles first!</div>
      ) : (
        <div className="m-grid">
          {items.map((item) => {
            const type = item.media_type || (item.first_air_date ? "tv" : "movie");
            const label = item.title || item.name || "Untitled";
            return (
              <Link key={`${type}-${item.id}`} to={`/title/${type}/${item.id}`} className="m-card">
                {item.poster_path ? (
                  <img src={`${POSTER}${item.poster_path}`} alt={label} className="m-card-img" loading="lazy" />
                ) : (
                  <div className="m-card-img" style={{ display: "grid", placeItems: "center", fontSize: 10 }}>ANTARCTIC</div>
                )}
                <div className="m-card-title">{label}</div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
