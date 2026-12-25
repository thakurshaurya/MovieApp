import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Play, Plus, Check, ChevronLeft, ChevronRight } from "lucide-react";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { getLocalHistoryList } from "../utils/vidora";

const POSTER = "https://image.tmdb.org/t/p/w500";
const HERO_IMG = "https://image.tmdb.org/t/p/w1280";
const WIDE_IMG = "https://image.tmdb.org/t/p/w500";
const TOTAL_HERO_SLIDES = 7;
const ROTATION_INTERVAL_MS = 6000;

function MobileRail({ title, items, link, isWide = false }) {
  if (!items || items.length === 0) return null;

  return (
    <section className="m-rail">
      <div className="m-rail-header">
        <h2 className="m-rail-title">{title}</h2>
        {link && (
          <Link to={link} className="m-rail-see-all">
            See all &rsaquo;
          </Link>
        )}
      </div>
      <div className="m-rail-row">
        {items.slice(0, 18).map((item) => {
          const type = item.media_type || item.mediaType || (item.first_air_date ? "tv" : "movie");
          const id = item.tmdbId || item.id;
          const label = item.title || item.name || "Untitled";
          const imgPath = isWide
            ? (item.backdropPath || item.backdrop_path || item.posterPath || item.poster_path)
            : (item.poster_path || item.posterPath || item.backdrop_path);
          const to = isWide
            ? `/watch/${type}/${id}${type === "tv" && item.season ? `?season=${item.season}&episode=${item.episode || 1}&startAt=${Math.floor(item.currentTime || 0)}` : ""}`
            : `/title/${type}/${id}`;
          const pct = item.duration > 0 ? Math.min(100, Math.round(((item.currentTime || 0) / item.duration) * 100)) : 0;

          return (
            <Link key={`${title}-${type}-${id}-${item.season || ""}-${item.episode || ""}`} to={to} className={`m-card ${isWide ? "m-card-wide" : ""}`}>
              {imgPath ? (
                <img src={`${isWide ? WIDE_IMG : POSTER}${imgPath}`} alt={label} className="m-card-img" loading="lazy" />
              ) : (
                <div className="m-card-img" style={{ display: "grid", placeItems: "center", fontSize: 11, color: "#64748b" }}>ANTARCTIC</div>
              )}
              {isWide && pct > 0 && (
                <div className="m-progress-bar">
                  <div className="m-progress-fill" style={{ width: `${pct}%` }} />
                </div>
              )}
              <div className="m-card-title">{label}</div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function MobileHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [userWatchlist, setUserWatchlist] = useState([]);
  const [aiRecs, setAiRecs] = useState([]);
  const [saved, setSaved] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  useEffect(() => {
    let mounted = true;
    api.get("/movies/home")
      .then((res) => {
        if (mounted) setData(res.data);
      })
      .catch(() => {});

    if (user) {
      api.get("/history?limit=10")
        .then((res) => {
          if (mounted) setHistory(res.data || []);
        })
        .catch(() => {});

      api.get("/watchlist")
        .then((res) => {
          if (mounted) setUserWatchlist(res.data || []);
        })
        .catch(() => {});
    } else {
      setHistory(getLocalHistoryList(10));
      setUserWatchlist([]);
    }
    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    let mounted = true;
    let guestTitles = [];
    if (!user) {
      try {
        const raw = localStorage.getItem("vidoraProgress");
        if (raw) {
          guestTitles = Object.values(JSON.parse(raw)).map((x) => x.title).filter(Boolean);
        }
      } catch {}
    }

    const req =
      guestTitles.length > 0
        ? api.post("/movies/recommendations/ai", { titles: guestTitles })
        : api.get("/movies/recommendations/ai");

    req
      .then((res) => {
        if (mounted) setAiRecs(res.data?.recommendations || []);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [user, history]);

  const spotlightItems = useMemo(() => {
    if (!data) return [];
    const pool = [
      ...(data.trending || []),
      ...(data.popularMovies || []),
      ...(data.popularTv || [])
    ];
    const valid = pool.filter((item) => (item.backdrop_path || item.poster_path) && item.overview && item.overview.length > 20);
    const unique = Array.from(new Map(valid.map((item) => [item.id, item])).values());
    return unique.slice(0, TOTAL_HERO_SLIDES);
  }, [data]);

  const totalSlides = spotlightItems.length;

  useEffect(() => {
    if (totalSlides <= 1) return;
    const timer = setInterval(() => {
      if (!isPausedRef.current) {
        setCurrentIndex((prev) => (prev + 1) % totalSlides);
      }
    }, ROTATION_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [totalSlides]);

  const hero = spotlightItems[currentIndex] || (data?.trending || []).find((x) => x.poster_path || x.backdrop_path) || data?.trending?.[0];
  const heroType = hero?.media_type || (hero?.first_air_date ? "tv" : "movie");
  const heroTitle = hero?.title || hero?.name || "Antarctic";
  const heroImg = hero?.backdrop_path || hero?.poster_path;

  useEffect(() => {
    if (hero && userWatchlist.length > 0) {
      setSaved(userWatchlist.some((item) => item.tmdbId === hero.id));
    } else {
      setSaved(false);
    }
  }, [hero, userWatchlist]);

  if (!data) {
    return <div className="m-loading">Loading Antarctic...</div>;
  }

  async function toggleHeroList() {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      if (saved) {
        await api.delete(`/watchlist/${heroType}/${hero.id}`);
        setSaved(false);
      } else {
        await api.post("/watchlist", {
          tmdbId: hero.id,
          mediaType: heroType,
          title: heroTitle,
          posterPath: hero.poster_path,
          backdropPath: hero.backdrop_path,
          voteAverage: hero.vote_average,
          releaseDate: hero.release_date || hero.first_air_date,
          overview: hero.overview
        });
        setSaved(true);
      }
    } catch {}
  }

  return (
    <div>
      <div className="m-cat-pills">
        <Link to="/tvshows" className="m-cat-pill">TV Shows</Link>
        <Link to="/movies" className="m-cat-pill">Movies</Link>
        <Link to="/bollywood" className="m-cat-pill">Bollywood</Link>
        <Link to="/watchlist" className="m-cat-pill">My List</Link>
      </div>

      {hero && (
        <div
          className="m-hero-wrap"
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className="m-hero-card"
            style={heroImg ? { backgroundImage: `url(${HERO_IMG}${heroImg})` } : {}}
            onClick={() => navigate(`/title/${heroType}/${hero.id}`)}
          >
            <div className="m-hero-body" onClick={(e) => e.stopPropagation()}>
              <h1 className="m-hero-title">{heroTitle}</h1>
              <div className="m-hero-meta">
                {heroType === "tv" ? "Series" : "Movie"}
                {hero.vote_average > 0 ? ` · ${Math.round(hero.vote_average * 10)}% Match` : ""}
              </div>
              <div className="m-hero-actions">
                <button
                  type="button"
                  className="m-btn-play"
                  onClick={() => navigate(`/watch/${heroType}/${hero.id}`)}
                >
                  <Play size={18} fill="currentColor" /> Play
                </button>
                <button type="button" className="m-btn-list" onClick={toggleHeroList}>
                  {saved ? <Check size={18} /> : <Plus size={18} />} My List
                </button>
              </div>
              {totalSlides > 1 && (
                <div className="m-hero-dots">
                  <button
                    type="button"
                    className="m-hero-arrow"
                    aria-label="Previous slide"
                    onClick={() => setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides)}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {spotlightItems.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`m-hero-dot ${idx === currentIndex ? "active" : ""}`}
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setCurrentIndex(idx)}
                    />
                  ))}
                  <button
                    type="button"
                    className="m-hero-arrow"
                    aria-label="Next slide"
                    onClick={() => setCurrentIndex((prev) => (prev + 1) % totalSlides)}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {history.length > 0 && <MobileRail title="Continue Watching" items={history} isWide />}
      {aiRecs.length > 0 && <MobileRail title="Recommended For You" items={aiRecs} link="/recommended" />}
      {user && userWatchlist.length > 0 && (
        <MobileRail title="From Your Watchlist" items={userWatchlist} link="/watchlist" />
      )}
      <MobileRail title="Trending This Week" items={data.trending} link="/explore?sort=popularity.desc" />
      <MobileRail title="Popular Feature Films" items={data.popularMovies} link="/movies?sort=popularity.desc" />
      <MobileRail title="Critically Acclaimed TV Shows" items={data.popularTv} link="/tvshows?sort=popularity.desc" />
      <MobileRail title="Action & Adventure" items={data.actionMovies} link="/movies?genre=28" />
      <MobileRail title="Sci-Fi & Future Worlds" items={data.scifiMovies} link="/movies?genre=878" />
      <MobileRail title="Comedy Hits" items={data.comedyMovies} link="/movies?genre=35" />
      <MobileRail title="Edge-of-Your-Seat Thrillers" items={data.thrillerMovies} link="/movies?genre=53" />
      <MobileRail title="Horror & Supernatural" items={data.horrorMovies} link="/movies?genre=27" />
      <MobileRail title="Crime & Gritty Drama" items={data.crimeDrama} link="/movies?genre=80" />
      <MobileRail title="Animation & Family" items={data.animationFamily} link="/movies?genre=16" />
      <MobileRail title="New Hindi Releases" items={data.newHindi} link="/movies?lang=hi&sort=primary_release_date.desc" />
      <MobileRail title="Trending Hindi This Week" items={data.trendingHindi} link="/movies?lang=hi&sort=popularity.desc" />
      <MobileRail title="All-Time Bollywood Classics" items={data.classicHindi} link="/movies?lang=hi&sort=vote_average.desc" />
      <MobileRail title="Indian TV & Web Series" items={data.indianSeries} link="/tvshows?lang=hi&sort=popularity.desc" />
      <MobileRail title="All-Time Classics" items={data.topRated} link="/movies?sort=vote_average.desc" />
    </div>
  );
}
