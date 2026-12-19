import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Droplets,
  Eye,
  Gauge,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Star,
  Wind,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compass, describeCode } from "@/lib/weather/codes";
import { useDesk } from "@/lib/weather/desk";
import {
  briefWeather,
  loadForecast,
  searchPlaces,
  type Forecast,
  type Place,
} from "@/lib/weather/api";

const STARTER: Place = {
  id: 1259229,
  name: "Pune",
  country: "India",
  admin: "Maharashtra",
  latitude: 18.5196,
  longitude: 73.8553,
};

export default function App() {
  const saved = useDesk((s) => s.saved);
  const pin = useDesk((s) => s.pin);
  const unpin = useDesk((s) => s.unpin);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [brief, setBrief] = useState("");
  const [briefSource, setBriefSource] = useState<"rules" | "">("");
  const [briefing, setBriefing] = useState(false);
  const [question, setQuestion] = useState("");
  const [booted, setBooted] = useState(false);

  async function openPlace(place: Place) {
    setHits([]);
    setQuery("");
    setError("");
    setBrief("");
    setBriefSource("");
    setLoading(true);
    try {
      setForecast(await loadForecast(place));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load weather.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (booted) return;
    setBooted(true);
    void openPlace(STARTER);
  }, [booted]);

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSearching(true);
    try {
      const places = await searchPlaces(query);
      setHits(places);
      if (places.length === 0) setError("No matching city. Try another spelling.");
    } catch (err) {
      setHits([]);
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  function ask(event: FormEvent) {
    event.preventDefault();
    if (!forecast) return;
    const rainChance = Math.max(0, ...forecast.hourly.map((h) => h.rain));
    setBriefing(true);
    setError("");
    try {
      const result = briefWeather({
        place: `${forecast.place.name}, ${forecast.place.country}`,
        temp: forecast.current.temp,
        feels: forecast.current.feels,
        condition: forecast.current.label,
        wind: forecast.current.wind,
        rainChance,
        question,
      });
      setBrief(result.text);
      setBriefSource(result.source);
      setQuestion("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Briefing failed.");
    } finally {
      setBriefing(false);
    }
  }

  const pinned = forecast ? saved.some((p) => p.id === forecast.place.id) : false;
  const chart = useMemo(
    () =>
      (forecast?.hourly ?? []).map((h) => ({
        label: h.time.slice(11, 16),
        temp: Math.round(h.temp),
        rain: h.rain,
      })),
    [forecast],
  );

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-sm font-medium tracking-wide text-primary uppercase">Weather desk</p>
          <h1 className="font-display text-4xl font-medium tracking-tight text-fg sm:text-5xl">
            Northline
          </h1>
        </div>
        <p className="max-w-sm text-sm text-muted">
          Live conditions from Open-Meteo. No API key needed. Briefings run only when you ask.
        </p>
      </header>

      <form onSubmit={onSearch} className="mb-4 flex gap-2">
        <label className="sr-only" htmlFor="city">
          City
        </label>
        <div className="flex min-h-12 flex-1 items-center gap-2 rounded-xl border border-border bg-surface px-3">
          <Search className="size-4 shrink-0 text-muted" aria-hidden />
          <input
            id="city"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a city — Mumbai, London, Tokyo"
            className="h-12 w-full bg-transparent text-fg outline-none placeholder:text-muted"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="min-h-12 rounded-xl bg-primary px-5 font-medium text-primary-fg disabled:opacity-60"
        >
          {searching ? "Searching" : "Search"}
        </button>
      </form>

      {hits.length > 0 && (
        <ul className="mb-6 overflow-hidden rounded-xl border border-border bg-surface">
          {hits.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => void openPlace(place)}
                className="flex min-h-12 w-full items-center gap-2 px-4 text-left hover:bg-raised"
              >
                <MapPin className="size-4 text-primary" aria-hidden />
                <span>
                  {place.name}
                  <span className="text-muted">
                    {" "}
                    · {[place.admin, place.country].filter(Boolean).join(", ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mb-4 flex items-center gap-2 text-sm text-danger">
          <AlertCircle className="size-4" aria-hidden />
          {error}
        </p>
      )}

      {loading && !forecast && (
        <p className="flex items-center gap-2 text-muted">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading the desk…
        </p>
      )}

      {forecast && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="rounded-xl border border-border bg-surface p-5 lg:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl text-fg">
                  {forecast.place.name}
                  <span className="text-muted">, {forecast.place.country}</span>
                </h2>
                <p className="text-sm text-muted">{forecast.current.label}</p>
              </div>
              <button
                type="button"
                onClick={() => (pinned ? unpin(forecast.place.id) : pin(forecast.place))}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm text-fg hover:bg-raised"
                aria-pressed={pinned}
              >
                <Star className={pinned ? "size-4 fill-primary text-primary" : "size-4"} />
                {pinned ? "Pinned" : "Pin city"}
              </button>
            </div>
            <p className="mt-4 font-display text-7xl leading-none tracking-tight text-fg">
              {Math.round(forecast.current.temp)}
              <span className="text-3xl text-muted">°C</span>
            </p>
            <p className="mt-2 text-muted">
              Feels like {Math.round(forecast.current.feels)}° · {forecast.timezone}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric icon={Droplets} label="Humidity" value={`${forecast.current.humidity}%`} />
              <Metric
                icon={Wind}
                label="Wind"
                value={`${Math.round(forecast.current.wind)} km/h ${compass(forecast.current.direction)}`}
              />
              <Metric
                icon={Gauge}
                label="Pressure"
                value={`${Math.round(forecast.current.pressure)} hPa`}
              />
              <Metric
                icon={Eye}
                label="Visibility"
                value={
                  forecast.current.visibilityKm == null
                    ? "—"
                    : `${forecast.current.visibilityKm} km`
                }
              />
            </dl>
          </section>

          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-3 flex items-center gap-2 font-medium text-fg">
              <Sparkles className="size-4 text-primary" aria-hidden />
              Desk briefing
            </h2>
            <form onSubmit={ask} className="flex flex-col gap-2">
              <label className="sr-only" htmlFor="ask">
                Ask about this weather
              </label>
              <textarea
                id="ask"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={3}
                placeholder="Optional: should I carry a coat, or is the evening dry?"
                className="rounded-xl border border-border bg-bg px-3 py-2 text-sm text-fg outline-none placeholder:text-muted"
              />
              <button
                type="submit"
                disabled={briefing}
                className="min-h-11 rounded-xl bg-primary font-medium text-primary-fg disabled:opacity-60"
              >
                {briefing ? "Writing…" : "Write briefing"}
              </button>
            </form>
            {brief && (
              <p className="mt-4 text-sm leading-relaxed text-fg">
                {brief}
                <span className="mt-2 block text-xs text-muted">Rule-based briefing</span>
              </p>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 lg:col-span-2">
            <h2 className="mb-4 font-medium text-fg">Next 24 hours</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart}>
                  <CartesianGrid stroke="#34382f" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#a39e90", fontSize: 12 }} interval={3} />
                  <YAxis tick={{ fill: "#a39e90", fontSize: 12 }} width={32} />
                  <Tooltip
                    contentStyle={{
                      background: "#1c1f1a",
                      border: "1px solid #34382f",
                      color: "#f4f0e6",
                    }}
                  />
                  <Line type="monotone" dataKey="temp" stroke="#e07a3d" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="mb-3 font-medium text-fg">Pinned</h2>
            {saved.length === 0 ? (
              <p className="text-sm text-muted">Pin a city to keep it on this desk.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {saved.map((place) => (
                  <li key={place.id}>
                    <button
                      type="button"
                      onClick={() => void openPlace(place)}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl px-2 text-left hover:bg-raised"
                    >
                      <span>
                        {place.name}
                        <span className="text-muted"> · {place.country}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="overflow-x-auto rounded-xl border border-border bg-surface lg:col-span-3">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <caption className="px-5 pt-5 text-left font-medium text-fg">
                Seven-day outlook
              </caption>
              <thead className="text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Day</th>
                  <th className="px-3 py-3 font-medium">Sky</th>
                  <th className="px-3 py-3 font-medium">High</th>
                  <th className="px-3 py-3 font-medium">Low</th>
                  <th className="px-5 py-3 font-medium">Rain</th>
                </tr>
              </thead>
              <tbody>
                {forecast.daily.map((day) => (
                  <tr key={day.date} className="border-t border-border">
                    <td className="px-5 py-3 text-fg">{formatDay(day.date)}</td>
                    <td className="px-3 py-3 text-fg">{describeCode(day.code).label}</td>
                    <td className="px-3 py-3 text-fg">{Math.round(day.high)}°</td>
                    <td className="px-3 py-3 text-muted">{Math.round(day.low)}°</td>
                    <td className="px-5 py-3 text-fg">{day.rain.toFixed(1)} mm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Wind;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-raised p-3">
      <dt className="flex items-center gap-1 text-xs tracking-wide text-muted uppercase">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-fg">{value}</dd>
    </div>
  );
}

function formatDay(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
