import { useCallback, useEffect, useState } from "react";
import { Sparkles, RotateCcw } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import MovieCard from "../components/MovieCard";

export default function Recommended() {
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
    <main className="page-shell" style={{ paddingTop: 96, paddingBottom: 80 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 28
        }}
      >
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            <Sparkles size={14} />
            <span>GROQ AI CURATION</span>
          </div>
          <h1 style={{ fontSize: "clamp(28px, 4vw, 42px)", fontWeight: 800, margin: "0 0 8px" }}>
            Recommended For You
          </h1>
          {tasteAnalysis && (
            <p style={{ color: "var(--text-secondary)", maxWidth: 680, margin: 0, fontSize: 14 }}>
              {tasteAnalysis}
            </p>
          )}
        </div>

        <button
          type="button"
          className="secondary-button"
          disabled={loading}
          onClick={() => loadRecommendations(true)}
        >
          <RotateCcw size={15} /> {loading ? "Generating..." : "Refresh AI Picks"}
        </button>
      </div>

      {error && <div className="notice">{error}</div>}

      {loading ? (
        <div className="loading">Curating 50+ personalized recommendations with Groq AI...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">No recommendations available yet. Watch a few titles first!</div>
      ) : (
        <div className="poster-grid">
          {items.map((item) => (
            <MovieCard key={`${item.media_type}-${item.id}`} item={item} />
          ))}
        </div>
      )}
    </main>
  );
}
