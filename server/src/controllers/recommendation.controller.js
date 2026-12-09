import ViewingHistory from "../models/ViewingHistory.js";

const BASE_TMDB = "https://api.tmdb.org/3";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Prioritized list of supported Groq models
const CANDIDATE_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant"
];

// 15-minute in-memory cache for AI recommendations
const aiCache = new Map();
const CACHE_TTL_MS = 15 * 60 * 1000;

export function invalidateAiCache(userId) {
  if (userId) {
    for (const key of aiCache.keys()) {
      if (key.startsWith(`user_${userId}`)) {
        aiCache.delete(key);
      }
    }
  }
}

async function tmdbFetch(path) {
  if (!process.env.TMDB_API_KEY) throw new Error("TMDB_API_KEY not configured");
  const sep = path.includes("?") ? "&" : "?";
  const url = `${BASE_TMDB}${path}${sep}api_key=${process.env.TMDB_API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDB error ${res.status}`);
  return res.json();
}

/**
 * Call Groq API with automatic model candidate fallback
 */
async function callGroqChat({ messages, maxTokens = 3500 }) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || apiKey === "your_groq_api_key_here") {
    return null;
  }

  let lastError = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const payload = {
        model,
        messages,
        response_format: { type: "json_object" },
        temperature: 0.6,
        max_tokens: maxTokens
      };

      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.warn(`Groq model ${model} failed (${response.status}): ${errorText.slice(0, 100)}... Trying next.`);
        lastError = new Error(`Groq ${model} failed (${response.status})`);
        continue;
      }

      const result = await response.json();
      const rawContent = result.choices?.[0]?.message?.content;
      if (rawContent) {
        return JSON.parse(rawContent);
      }
    } catch (err) {
      console.warn(`Groq model ${model} error:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error("All Groq candidate models failed");
}

/**
 * Match a text title to a verified TMDB entry with posters and metadata
 */
async function matchTitleWithTmdb(title, preferredType) {
  try {
    const searchRes = await tmdbFetch(
      `/search/multi?query=${encodeURIComponent(title)}&include_adult=false`
    );
    const results = searchRes.results || [];
    if (results.length === 0) return null;

    // Filter to valid media types with poster art
    const match =
      results.find(
        (r) =>
          (!preferredType || r.media_type === preferredType) &&
          (r.poster_path || r.backdrop_path)
      ) ||
      results.find((r) => r.poster_path || r.backdrop_path) ||
      results[0];

    if (!match) return null;

    return {
      id: match.id,
      tmdbId: match.id,
      media_type: match.media_type || preferredType || "movie",
      title: match.title || match.name || title,
      poster_path: match.poster_path,
      backdrop_path: match.backdrop_path,
      vote_average: typeof match.vote_average === "number" ? Math.round(match.vote_average * 10) / 10 : 0,
      overview: match.overview || "",
      release_date: match.release_date || match.first_air_date || ""
    };
  } catch {
    return null;
  }
}

/**
 * Controller: Get AI-powered recommendations based on watch history
 * Route: GET /api/movies/recommendations/ai
 * Accepts query: ?refresh=true and optional body titles
 */
export async function getAiRecommendations(req, res) {
  try {
    const groqKey = process.env.GROQ_API_KEY?.trim();
    const isGroqConfigured = Boolean(groqKey && groqKey !== "your_groq_api_key_here");

    if (!isGroqConfigured) {
      return res.json({
        groqConfigured: false,
        message: "Groq API key not configured. Add GROQ_API_KEY to server/.env to enable AI recommendations.",
        tasteAnalysis: "Enter your Groq API key in server/.env to generate personalized recommendations with Llama 3.3.",
        recommendations: []
      });
    }

    const userId = req.user?.id;
    const forceRefresh = req.query.refresh === "true";
    const requestedCount = Math.min(100, Math.max(22, parseInt(req.query.count, 10) || 25));
    const baseKey = userId ? `user_${userId}` : `guest_${JSON.stringify(req.body?.titles || [])}`;
    const cacheKey = `${baseKey}_c${requestedCount}`;

    if (!forceRefresh && aiCache.has(cacheKey)) {
      const cached = aiCache.get(cacheKey);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return res.json(cached.data);
      }
      aiCache.delete(cacheKey);
    }

    // 1. Gather viewing history
    let watchHistoryItems = [];
    if (userId) {
      const records = await ViewingHistory.find({ userId })
        .sort({ lastWatchedAt: -1 })
        .limit(12);

      watchHistoryItems = records.map((r) => ({
        title: r.title,
        mediaType: r.mediaType,
        season: r.season,
        episode: r.episode,
        progress: r.progress > 0 ? `${r.progress}% watched` : "started",
        overview: r.overview ? r.overview.slice(0, 100) : ""
      }));
    }

    // Also support guest titles passed from client vidoraProgress
    if (watchHistoryItems.length === 0 && Array.isArray(req.body?.titles)) {
      watchHistoryItems = req.body.titles.slice(0, 10).map((t) =>
        typeof t === "string" ? { title: t } : t
      );
    }

    // 2. Prepare Groq Prompt
    const hasHistory = watchHistoryItems.length > 0;
    const historyContext = hasHistory
      ? watchHistoryItems
          .map(
            (item, idx) =>
              `${idx + 1}. "${item.title}" (${item.mediaType || "film"}) - ${item.progress || "watched"}`
          )
          .join("\n")
      : "No watch history recorded yet. The user enjoys acclaimed, high-concept, narrative-driven cinema and prestige television.";

    const batchSize = requestedCount > 45 ? Math.ceil(requestedCount / 2) : requestedCount;

    const buildSystemPrompt = (count, angle) => `You are Antarctic Cinema's lead AI curator.
Your task is to analyze the user's viewing history and recommend ${count} outstanding movies or TV series tailored specifically to their taste (${angle}).

Strict rules:
1. Provide ${count} distinct, acclaimed titles that directly complement the genres, tone, psychological depth, or pacing of the titles in their watch history.
2. Provide a concise 1-sentence personalized explanation ("reason") for each recommendation.
3. Return ONLY valid JSON matching this exact structure:
{
  "tasteAnalysis": "A 1-2 sentence compelling summary of their unique cinematic profile and preferences",
  "recommendations": [
    {
      "title": "Exact Title of Movie or Series",
      "mediaType": "movie" | "tv",
      "reason": "1 sentence explaining why they will love it"
    }
  ]
}`;

    // 3. Call Groq (2 parallel batches when requesting 50-100 titles)
    let groqResponse;
    let combinedRecs = [];

    if (requestedCount > 45) {
      const [batch1, batch2] = await Promise.all([
        callGroqChat({
          maxTokens: 7000,
          messages: [
            { role: "system", content: buildSystemPrompt(batchSize, "mainstream hits & acclaimed favorites") },
            { role: "user", content: `Here is my watch history:\n${historyContext}\n\nGenerate ${batchSize} personalized recommendations.` }
          ]
        }),
        callGroqChat({
          maxTokens: 7000,
          messages: [
            { role: "system", content: buildSystemPrompt(batchSize, "cult classics, international cinema, & hidden gems") },
            { role: "user", content: `Here is my watch history:\n${historyContext}\n\nGenerate ${batchSize} DIFFERENT personalized recommendations (hidden gems, thrillers, series, and classics).` }
          ]
        }).catch(() => null)
      ]);
      groqResponse = batch1 || batch2;
      combinedRecs = [
        ...(batch1?.recommendations || []),
        ...(batch2?.recommendations || [])
      ];
    } else {
      groqResponse = await callGroqChat({
        maxTokens: 3500,
        messages: [
          { role: "system", content: buildSystemPrompt(requestedCount, "curated picks") },
          { role: "user", content: `Here is my watch history:\n${historyContext}\n\nPlease generate my ${requestedCount} personalized recommendations.` }
        ]
      });
      combinedRecs = groqResponse?.recommendations || [];
    }

    if (!groqResponse || combinedRecs.length === 0) {
      throw new Error("Invalid response format received from Groq");
    }

    // 4. Enrich Groq titles with TMDB posters, backdrops, and ratings
    const enrichedPromises = combinedRecs.map(async (rec) => {
      const tmdbData = await matchTitleWithTmdb(rec.title, rec.mediaType);
      if (!tmdbData) return null;
      return {
        ...tmdbData,
        aiReason: rec.reason || "Recommended based on your viewing history."
      };
    });

    let enrichedResults = (await Promise.all(enrichedPromises)).filter(Boolean);

    // Deduplicate by tmdb ID
    const seenIds = new Set();
    enrichedResults = enrichedResults.filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    });

    // Ensure we always meet requestedCount (e.g. 25 on Home, 80-90 on Recommended page)
    if (enrichedResults.length < requestedCount) {
      try {
        const pages = requestedCount > 45
          ? ["/trending/all/week?page=1", "/trending/all/week?page=2", "/movie/popular?page=1", "/movie/top_rated?page=1", "/tv/popular?page=1"]
          : ["/trending/all/week?page=1"];
        const fallbacks = await Promise.all(pages.map((p) => tmdbFetch(p).catch(() => ({ results: [] }))));
        for (const fb of fallbacks) {
          for (const item of (fb.results || [])) {
            if (enrichedResults.length >= requestedCount) break;
            if (item.poster_path && !seenIds.has(item.id)) {
              seenIds.add(item.id);
              enrichedResults.push({
                id: item.id,
                tmdbId: item.id,
                media_type: item.media_type || (item.first_air_date ? "tv" : "movie"),
                title: item.title || item.name,
                poster_path: item.poster_path,
                backdrop_path: item.backdrop_path,
                vote_average: typeof item.vote_average === "number" ? Math.round(item.vote_average * 10) / 10 : 0,
                overview: item.overview || "",
                release_date: item.release_date || item.first_air_date || "",
                aiReason: "Popular title matching your genre preferences."
              });
            }
          }
        }
      } catch {
        // Fallback fetch error ignored
      }
    }

    const finalResponse = {
      groqConfigured: true,
      tasteAnalysis:
        groqResponse.tasteAnalysis ||
        "Curated specifically for you based on your recent viewing history.",
      recommendations: enrichedResults,
      generatedAt: new Date().toISOString()
    };

    // Cache the result
    aiCache.set(cacheKey, { timestamp: Date.now(), data: finalResponse });

    res.json(finalResponse);
  } catch (error) {
    console.error("getAiRecommendations error:", error);
    res.status(500).json({
      groqConfigured: Boolean(process.env.GROQ_API_KEY),
      message: error.message || "Failed to generate AI recommendations",
      recommendations: []
    });
  }
}
