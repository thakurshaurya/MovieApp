import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Flame, Calendar, Tag, RotateCcw } from "lucide-react";
import api from "../api";
import FilterDropdown from "../components/FilterDropdown";

const POSTER = "https://image.tmdb.org/t/p/w185";

const SORTS = [
  { value: "popularity.desc", label: "Most Popular / Watched" },
  { value: "vote_average.desc", label: "Highest Rated" },
  { value: "primary_release_date.desc", label: "Recently Released" },
  { value: "revenue.desc", label: "Highest Box Office" }
];

const YEARS = Array.from({ length: 56 }, (_, i) => 2025 - i);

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

  const [availableGenres, setAvailableGenres] = useState([]);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/movies/genres/${mediaType}`)
      .then((res) => setAvailableGenres(res.data || []))
      .catch(() => setAvailableGenres([]));
  }, [mediaType]);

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
        setTotalResults(res.data?.totalResults || 0);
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

  function updateParam(key, val) {
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  }

  function resetFilters() {
    const next = new URLSearchParams();
    if (lang) next.set("lang", lang);
    setSearchParams(next);
  }

  const hasActiveFilters = sortBy !== "popularity.desc" || year !== "" || genre !== "";

  return (
    <div className="tv-page-container">
      <div className="tv-page-header" style={{ marginBottom: 18 }}>
        <h1 className="tv-page-title">{pageTitle}</h1>
        {totalResults > 0 && !loading && (
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#38bdf8",
              background: "rgba(56, 189, 248, 0.1)",
              border: "1px solid rgba(56, 189, 248, 0.28)",
              padding: "8px 16px",
              borderRadius: 999
            }}
          >
            {totalResults.toLocaleString()} titles
          </span>
        )}
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 40,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 12,
          padding: "14px 16px",
          marginBottom: 24,
          borderRadius: 16,
          background: "rgba(10, 18, 32, 0.85)",
          border: "1px solid rgba(56, 189, 248, 0.16)"
        }}
      >
        <div style={{ flex: "1 1 180px", minWidth: 175 }}>
          <FilterDropdown
            focusableClass="tv-focusable"
            icon={Flame}
            value={sortBy}
            options={SORTS}
            onChange={(val) => updateParam("sort", val)}
          />
        </div>
        <div style={{ flex: "1 1 180px", minWidth: 175 }}>
          <FilterDropdown
            focusableClass="tv-focusable"
            icon={Calendar}
            value={year}
            placeholder="All Release Years"
            options={[
              { value: "", label: "All Release Years" },
              ...YEARS.map((yr) => ({ value: String(yr), label: String(yr) }))
            ]}
            onChange={(val) => updateParam("year", val)}
          />
        </div>
        <div style={{ flex: "1 1 180px", minWidth: 175 }}>
          <FilterDropdown
            focusableClass="tv-focusable"
            icon={Tag}
            value={genre}
            placeholder="All Genres"
            options={[
              { value: "", label: "All Genres" },
              ...availableGenres.map((g) => ({ value: String(g.id), label: g.name }))
            ]}
            onChange={(val) => updateParam("genre", val)}
          />
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            className="tv-btn-secondary tv-focusable"
            style={{ padding: "10px 16px", fontSize: 13, borderRadius: 12 }}
            onClick={resetFilters}
          >
            <RotateCcw size={14} /> Reset
          </button>
        )}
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
