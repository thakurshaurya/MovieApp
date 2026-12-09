import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Flame, Calendar, Tag, RotateCcw } from "lucide-react";
import api from "../api";
import FilterDropdown from "../components/FilterDropdown";

const POSTER = "https://image.tmdb.org/t/p/w342";

const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most Popular" },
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

export default function MobileExplore({ mediaType = "movie" }) {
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
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [mediaType, sortBy, genre, lang, year, page]);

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

  const pageTitle = genre && GENRE_NAMES[genre]
    ? (lang === "hi" ? `Hindi ${GENRE_NAMES[genre]}` : GENRE_NAMES[genre])
    : lang === "hi"
    ? (mediaType === "tv" ? "Indian TV & Web Series" : "Bollywood & Hindi Movies")
    : mediaType === "tv"
    ? "TV Shows"
    : "Movies";

  return (
    <div className="m-page">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
        <h1 className="m-page-title" style={{ margin: 0 }}>{pageTitle}</h1>
        {totalResults > 0 && !loading && (
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: "#38bdf8",
              background: "rgba(56, 189, 248, 0.1)",
              border: "1px solid rgba(56, 189, 248, 0.25)",
              padding: "5px 11px",
              borderRadius: 999,
              flexShrink: 0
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
          gap: 8,
          marginBottom: 16
        }}
      >
        <FilterDropdown
          compact
          label="Sort"
          icon={Flame}
          value={sortBy}
          options={SORT_OPTIONS}
          onChange={(val) => updateParam("sort", val)}
        />
        <FilterDropdown
          compact
          label="Year"
          icon={Calendar}
          value={year}
          placeholder="All Years"
          options={[
            { value: "", label: "All Release Years" },
            ...YEARS.map((yr) => ({ value: String(yr), label: String(yr) }))
          ]}
          onChange={(val) => updateParam("year", val)}
        />
        <FilterDropdown
          compact
          label="Genre"
          icon={Tag}
          value={genre}
          placeholder="All Genres"
          options={[
            { value: "", label: "All Genres" },
            ...availableGenres.map((g) => ({ value: String(g.id), label: g.name }))
          ]}
          onChange={(val) => updateParam("genre", val)}
        />
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "8px 12px",
              borderRadius: 12,
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.28)",
              color: "#f87171",
              fontSize: 12.5,
              fontWeight: 700
            }}
          >
            <RotateCcw size={13} /> Reset
          </button>
        )}
      </div>

      {loading && page === 1 ? (
        <div className="m-loading">Loading...</div>
      ) : (
        <>
          <div className="m-grid">
            {items.map((item) => {
              const type = item.media_type || (item.first_air_date ? "tv" : mediaType);
              const label = item.title || item.name;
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
          {page < totalPages && (
            <div style={{ marginTop: 18, textAlign: "center" }}>
              <button type="button" className="m-btn-list" style={{ width: "100%" }} onClick={() => setPage((p) => p + 1)}>
                {loading ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
