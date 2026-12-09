import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api";

const POSTER = "https://image.tmdb.org/t/p/w342";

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
  const [searchParams] = useSearchParams();
  const sortBy = searchParams.get("sort") || "popularity.desc";
  const genre = searchParams.get("genre") || "";
  const lang = searchParams.get("lang") || "";
  const year = searchParams.get("year") || "";

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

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

  const pageTitle = genre && GENRE_NAMES[genre]
    ? (lang === "hi" ? `Hindi ${GENRE_NAMES[genre]}` : GENRE_NAMES[genre])
    : lang === "hi"
    ? (mediaType === "tv" ? "Indian TV & Web Series" : "Bollywood & Hindi Movies")
    : mediaType === "tv"
    ? "TV Shows"
    : "Movies";

  return (
    <div className="m-page">
      <h1 className="m-page-title">{pageTitle}</h1>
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
