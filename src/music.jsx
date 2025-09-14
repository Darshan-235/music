// MoodMusic - Single-file React app (App.jsx)
// ------------------------------------------------
// Updated:
// - Background images change based on mood (unique per mood)
// - Expanded language options: English, Hindi, Telugu, Kannada, Tamil, Korean, Japanese
// - UI/UX heavy with clean design
// - Fixed background image orientation and smoother transitions

import React, { useEffect, useMemo, useState } from 'react';

const YOUTUBE_API_KEY = 'api_key'; // <-- Replace this
const DEFAULT_MAX_RESULTS = 12;

// moods mapping => theme details (palette + background image)
const MOODS = [
  {
    id: 'happy',
    label: 'Happy',
    base: 'light',
    palette: ['#FFFBCC', '#FFD59E', '#FF9F9F'],
    bgImage: 'https://images.unsplash.com/photo-1503264116251-35a269479413?auto=format&fit=crop&w=1600&q=80&orient=landscape',
  },
  {
    id: 'sad',
    label: 'Sad',
    base: 'dark',
    palette: ['#0F172A', '#1E293B', '#334155'],
    bgImage: 'https://images.unsplash.com/photo-1476782916354-326ab24c93df?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fHNhZHxlbnwwfDB8MHx8fDA%3D?auto=format&fit=crop&w=1600&q=80&orient=landscape',
  },
  {
    id: 'chill',
    label: 'Chill',
    base: 'dark',
    palette: ['#E6FFFA', '#BEE3D6', '#7DD3FC'],
    bgImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80&orient=landscape',
  },
  {
    id: 'energetic',
    label: 'Energetic',
    base: 'light',
    palette: ['#FFF7ED', '#FFDDAA', '#FF7A7A'],
    bgImage: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=80&orient=landscape',
  },
  {
    id: 'romantic',
    label: 'Romantic',
    base: 'light',
    palette: ['#FFF0F6', '#FFDFE4', '#FFC6D3'],
    bgImage: 'https://images.unsplash.com/photo-1496307042754-b4aa456c4a2d?auto=format&fit=crop&w=1600&q=80&orient=landscape',
  },
  {
    id: 'angry',
    label: 'Angry',
    base: 'dark',
    palette: ['#2B0505', '#6B0000', '#FF3B30'],
    bgImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1600&q=80&orient=landscape',
  },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'te', label: 'Telugu' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ta', label: 'Tamil' },
  { code: 'ko', label: 'Korean' },
  { code: 'ja', label: 'Japanese' },
];

const VIBES = ['Any', 'Acoustic', 'Lo-fi', 'Party', 'Indie', 'Electronic'];

function encodeQuery(q) {
  return encodeURIComponent(q);
}

function spotifySearchUrl(query) {
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
}

function youtubeWatchUrl(videoId) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

function mapMoodToTheme(moodId) {
  const found = MOODS.find(m => m.id === moodId) || MOODS[0];
  const gradient = `linear-gradient(135deg, ${found.palette[0]}, ${found.palette[2]})`;
  const textDark = found.base === 'light';
  return { gradient, textDark, palette: found.palette, bgImage: found.bgImage };
}

async function searchYouTube({ q, maxResults = DEFAULT_MAX_RESULTS, order = 'relevance', publishedAfter }) {
  if (!YOUTUBE_API_KEY) throw new Error('NO_API_KEY');
  const base = 'https://www.googleapis.com/youtube/v3/search';
  const params = new URLSearchParams({
    part: 'snippet',
    q,
    type: 'video',
    key: YOUTUBE_API_KEY,
    maxResults: String(maxResults),
    order,
  });
  if (publishedAfter) params.set('publishedAfter', publishedAfter);
  const url = `${base}?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube API error: ${res.status}`);
  const data = await res.json();
  return data.items.map(it => ({
    videoId: it.id.videoId,
    title: it.snippet.title,
    channelTitle: it.snippet.channelTitle,
    thumbnail: it.snippet.thumbnails?.high?.url || it.snippet.thumbnails?.default?.url,
    publishTime: it.snippet.publishTime,
  }));
}

export default function App() {
  const [mood, setMood] = useState('happy');
  const [language, setLanguage] = useState('en');
  const [vibe, setVibe] = useState('Any');
  const [queryText, setQueryText] = useState('');
  const [results, setResults] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [newReleasesOnly, setNewReleasesOnly] = useState(false);

  const theme = useMemo(() => mapMoodToTheme(mood), [mood]);

  useEffect(() => {
    setResults([]);
    setCurrent(null);
    setError(null);
  }, [mood, language, vibe]);

  function buildSearchQuery() {
    const parts = [mood, language, vibe !== 'Any' ? vibe : '', queryText].filter(Boolean);
    return parts.join(' ') + ' songs';
  }

  function pickRandomFromResults(items) {
    if (!items || items.length === 0) return null;
    const i = Math.floor(Math.random() * items.length);
    return items[i];
  }

  async function handleGiveMeSong() {
    setError(null);
    setLoading(true);
    try {
      if (results.length === 0) {
        const q = buildSearchQuery();
        let publishedAfter;
        if (newReleasesOnly) {
          const d = new Date();
          d.setDate(d.getDate() - 30);
          publishedAfter = d.toISOString();
        }

        if (YOUTUBE_API_KEY) {
          const items = await searchYouTube({ q, maxResults: DEFAULT_MAX_RESULTS, order: newReleasesOnly ? 'date' : 'relevance', publishedAfter });
          setResults(items);
          setCurrent(pickRandomFromResults(items));
        } else {
          const ytSearch = `https://www.youtube.com/results?search_query=${encodeQuery(buildSearchQuery())}`;
          window.open(ytSearch, '_blank');
          setError('No YouTube API key provided — opened YouTube search in a new tab.');
        }
      } else {
        setCurrent(pickRandomFromResults(results));
      }
    } catch (err) {
      console.error(err);
      if (err.message === 'NO_API_KEY') setError('No YouTube API key set.');
      else setError(err.message || 'Unknown error');
    }
    setLoading(false);
  }

  function handleOpenSpotify() {
    if (!current) return;
    const q = `${current.title} ${current.channelTitle}`;
    window.open(spotifySearchUrl(q), '_blank');
  }

  function handleOpenYouTube() {
    if (!current) return;
    window.open(youtubeWatchUrl(current.videoId), '_blank');
  }

  const moodButtons = MOODS.map(m => (
    <button key={m.id} onClick={() => setMood(m.id)} className={`px-3 py-1 rounded-full text-sm transition-all ${m.id === mood ? 'ring-2 ring-offset-2 ring-opacity-60' : 'opacity-80 hover:scale-105'}`}>
      {m.label}
    </button>
  ));

  return (
    <div className="min-h-screen flex items-center justify-center p-6 transition-all duration-700 ease-in-out" style={{ backgroundImage: `url(${theme.bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center center', backgroundRepeat: 'no-repeat' }}>
      <div className={`w-full max-w-3xl backdrop-blur-md bg-white/10 rounded-2xl p-6 shadow-2xl`}>
        <header className="flex items-center justify-between mb-4">
          <div>
            <h1 className={`text-2xl font-extrabold tracking-tight ${theme.textDark ? 'text-gray-900' : 'text-white'}`}>MoodMusic</h1>
            <p className={`text-sm ${theme.textDark ? 'text-gray-700' : 'text-gray-200'}`}>Pick mood & language → get a track. UI adapts to mood.</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs">New releases</label>
            <input type="checkbox" checked={newReleasesOnly} onChange={e => setNewReleasesOnly(e.target.checked)} className="w-5 h-5" />
          </div>
        </header>

        <main>
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="col-span-2">
              <div className="mb-2 text-xs uppercase opacity-80">Mood</div>
              <div className="flex gap-2 flex-wrap">{moodButtons}</div>

              <div className="mt-4">
                <div className="mb-2 text-xs uppercase opacity-80">Language</div>
                <select value={language} onChange={e => setLanguage(e.target.value)} className="w-48 px-3 py-2 rounded-md bg-white/60">
                  {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
                </select>
              </div>

              <div className="mt-4">
                <div className="mb-2 text-xs uppercase opacity-80">Vibe</div>
                <div className="flex gap-2 flex-wrap">
                  {VIBES.map(v => (
                    <button key={v} onClick={() => setVibe(v)} className={`px-3 py-1 rounded-full text-sm ${v === vibe ? 'ring-2' : 'opacity-80 hover:scale-105'}`}>{v}</button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <input value={queryText} onChange={e => setQueryText(e.target.value)} placeholder="Optional: artist, keyword..." className="w-full px-3 py-2 rounded-md bg-white/50" />
              </div>

            </div>

            <div className="col-span-1 self-start">
              <div className="p-4 rounded-xl bg-white/6 border border-white/10">
                <div className="text-xs uppercase opacity-80 mb-2">Preview</div>
                <div className="text-sm mb-3">{buildSearchQuery()}</div>
                <button onClick={handleGiveMeSong} disabled={loading} className="w-full py-3 rounded-lg font-semibold shadow-inner">
                  {loading ? 'Searching...' : (results.length === 0 ? 'Give me song' : 'Give me another')}
                </button>
              </div>
            </div>
          </section>

          <section>
            {error && <div className="mb-4 p-3 bg-red-100 text-red-800 rounded">{error}</div>}

            {current ? (
              <div className="p-4 rounded-xl bg-white/6 border border-white/10 flex gap-4 items-center">
                <img src={current.thumbnail} alt="thumb" className="w-36 h-36 rounded-lg object-cover shadow" />
                <div className="flex-1">
                  <div className="text-lg font-semibold">{current.title}</div>
                  <div className="text-sm opacity-80">{current.channelTitle}</div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={handleOpenYouTube} className="px-4 py-2 rounded-md border">Open on YouTube</button>
                    <button onClick={handleOpenSpotify} className="px-4 py-2 rounded-md border">Open on Spotify</button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 rounded-xl border border-white/6 text-center opacity-90">No track yet — click "Give me song" to start</div>
            )}
          </section>

        </main>
      </div>
    </div>
  );
}
