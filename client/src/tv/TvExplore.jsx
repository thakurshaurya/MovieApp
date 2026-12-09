import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api";

const POSTER = "https://image.tmdb.org/t/p/w185";

const SORTS = [
  { value: "popularity.desc", label: "Most Popular" },
  { value: "vote_average.desc", label: "Top Rated" },
  { value: "primary_release_date.desc", label: "Latest" }
];

const GENRE_NAMES = {
  28: "Action & Adventure",
  878: "Sci-Fi & Future Worlds",
  35: "Comedy Hits",
  53: "Thrillers",
  27: "Horror & Supernatural",
  80: "Crime & Drama",
  16: "Animation & Family",
  10749: "Romantic Cinema",
  18: "Acclaimed Drama"
};

export default function TvExplore({ mediaType = "movie" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const sortBy = searchParams.get("sort") || "popularity.desc";
  const genre = searchParams.get("genre") || "";
  const lang = searchParams.get("lang") || "";
  const year = searchParams.get("year") || "";

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setPage(1);
    setItems([]);
  }, [mediaType, sortBy, genre, lang, year]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    api.get(`/movies/discover/${mediaType}`, {
      params: {
        page,
        sort_by: sortBy,
        genre: genre || undefined,
        lang: lang || undefined,
        year: year || undefined
      }
    })
      .then((res) => {
        if (!mounted) return;
        const list = res.data?.results || [];
        setTotalPages(res.data?.totalPages || 1);
        setItems((prev) => {
          if (page === 1) return list;
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...list.filter((x) => !seen.has(x.id))];
        });
      })
      .catch(() => {
        if (mounted) setError("Could not load titles. Check your connection.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [mediaType, sortBy, genre, lang, year, page]);

  const pageTitle = genre && GENRE_NAMES[genre]
    ? (lang === "hi" ? `Hindi ${GENRE_NAMES[genre]}` : GENRE_NAMES[genre])
    : lang === "hi"
    ? (mediaType === "tv" ? "Indian TV & Web Series" : "Bollywood & Hindi Movies")
    : mediaType === "tv"
    ? "TV Series"
    : "Movies";

  function handleSortChange(nextSort) {
    const next = new URLSearchParams(searchParams);
    next.set("sort", nextSort);
    setSearchParams(next);
  }

  return (
    <div className="tv-page-container">
      <div className="tv-page-header">
        <h1 className="tv-page-title">{pageTitle}</h1>
        <div className="tv-filter-pills">
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`tv-pill tv-focusable ${sortBy === s.value ? "active" : ""}`}
              onClick={() => handleSortChange(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="tv-notice">{error}</div>}

      {loading && page === 1 ? (
        <div className="tv-loading">Loading {mediaType === "tv" ? "series" : "movies"}...</div>
      ) : (
        <>
          <div className="tv-grid">
            {items.map((item) => {
              const type = item.media_type || (item.first_air_date ? "tv" : mediaType);
              const label = item.title || item.name;
              const itemYear = (item.release_date || item.first_air_date || "").slice(0, 4);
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
                    <span className="tv-card-sub">{itemYear || (type === "tv" ? "Series" : "Movie")}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {page < totalPages && (
            <div style={{ marginTop: 28, display: "flex", justifyContent: "center" }}>
              <button
                type="button"
                className="tv-btn-secondary tv-focusable"
                disabled={loading}
                onClick={() => setPage((p) => p + 1)}
              >
                {loading ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
