import { useEffect, useState } from "react";
import api from "../api";
import ContentRow from "../components/ContentRow";

export default function Bollywood() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api.get("/movies/bollywood")
      .then((res) => {
        if (mounted) setData(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="page-shell">
        <div className="loading">Loading Bollywood & Hindi Cinema...</div>
      </main>
    );
  }

  return (
    <main className="page-shell" style={{ paddingTop: 32 }}>
      <h1 style={{ fontSize: "clamp(28px, 4vw, 42px)", fontWeight: 800, marginBottom: 20 }}>
        Bollywood & Hindi Cinema
      </h1>
      <ContentRow title="Trending Hindi Movies" subtitle="Popular Bollywood blockbusters" items={data?.trendingHindi || []} link="/movies?lang=hi&sort=popularity.desc" />
      <ContentRow title="New Hindi Releases" subtitle="Latest Hindi films" items={data?.newHindi || []} link="/movies?lang=hi&sort=primary_release_date.desc" />
      <ContentRow title="Hindi Action & Thrillers" subtitle="High-octane Bollywood action" items={data?.hindiAction || []} link="/movies?lang=hi&genre=28" />
      <ContentRow title="Bollywood Comedy Hits" subtitle="Laugh-out-loud Hindi comedies" items={data?.hindiComedy || []} link="/movies?lang=hi&genre=35" />
      <ContentRow title="Romantic Hindi Cinema" subtitle="Love stories and musical hits" items={data?.hindiRomance || []} link="/movies?lang=hi&genre=10749" />
      <ContentRow title="Acclaimed Hindi Drama" subtitle="Powerful storytelling and performances" items={data?.hindiDrama || []} link="/movies?lang=hi&genre=18" />
      <ContentRow title="Indian Web Series" subtitle="Top Hindi series" items={data?.indianSeries || []} link="/tvshows?lang=hi&sort=popularity.desc" />
      <ContentRow title="Classic Hindi Cinema" subtitle="Timeless favorites" items={data?.classicHindi || []} link="/movies?lang=hi&sort=vote_average.desc" />
    </main>
  );
}
