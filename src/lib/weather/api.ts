import { describeCode, ruleBrief } from "./codes";

export type Place = {
  id: number;
  name: string;
  country: string;
  admin: string;
  latitude: number;
  longitude: number;
};

export type HourPoint = { time: string; temp: number; rain: number; code: number };
export type DayPoint = {
  date: string;
  code: number;
  high: number;
  low: number;
  rain: number;
};

export type Forecast = {
  place: Place;
  timezone: string;
  current: {
    time: string;
    temp: number;
    feels: number;
    humidity: number;
    code: number;
    label: string;
    wind: number;
    direction: number;
    pressure: number;
    visibilityKm: number | null;
  };
  hourly: HourPoint[];
  daily: DayPoint[];
};

type GeoHit = {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
};

export async function searchPlaces(query: string): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2 || q.length > 80) {
    throw new Error("Enter at least 2 letters.");
  }
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", q);
  url.searchParams.set("count", "6");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  const res = await fetch(url);
  if (!res.ok) throw new Error("Place search failed. Try again.");
  const body = (await res.json()) as { results?: GeoHit[] };
  return (body.results ?? []).map((hit) => ({
    id: hit.id,
    name: hit.name,
    country: hit.country ?? "",
    admin: hit.admin1 ?? "",
    latitude: hit.latitude,
    longitude: hit.longitude,
  }));
}

export async function loadForecast(place: Place): Promise<Forecast> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(place.latitude));
  url.searchParams.set("longitude", String(place.longitude));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "pressure_msl",
      "visibility",
    ].join(","),
  );
  url.searchParams.set("hourly", "temperature_2m,precipitation_probability,weather_code");
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
  );
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", "auto");
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather service is unavailable.");
  const body = (await res.json()) as {
    timezone: string;
    current: {
      time: string;
      temperature_2m: number;
      apparent_temperature: number;
      relative_humidity_2m: number;
      weather_code: number;
      wind_speed_10m: number;
      wind_direction_10m: number;
      pressure_msl: number;
      visibility?: number;
    };
    hourly: {
      time: string[];
      temperature_2m: number[];
      precipitation_probability: number[];
      weather_code: number[];
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
    };
  };
  const now = body.current.time;
  const start = Math.max(0, body.hourly.time.findIndex((t) => t >= now));
  const hourly = body.hourly.time.slice(start, start + 24).map((time, i) => ({
    time,
    temp: body.hourly.temperature_2m[start + i] ?? 0,
    rain: body.hourly.precipitation_probability[start + i] ?? 0,
    code: body.hourly.weather_code[start + i] ?? 0,
  }));
  return {
    place,
    timezone: body.timezone,
    current: {
      time: body.current.time,
      temp: body.current.temperature_2m,
      feels: body.current.apparent_temperature,
      humidity: body.current.relative_humidity_2m,
      code: body.current.weather_code,
      label: describeCode(body.current.weather_code).label,
      wind: body.current.wind_speed_10m,
      direction: body.current.wind_direction_10m,
      pressure: body.current.pressure_msl,
      visibilityKm:
        body.current.visibility == null
          ? null
          : Math.round(body.current.visibility / 100) / 10,
    },
    hourly,
    daily: body.daily.time.map((date, i) => ({
      date,
      code: body.daily.weather_code[i] ?? 0,
      high: body.daily.temperature_2m_max[i] ?? 0,
      low: body.daily.temperature_2m_min[i] ?? 0,
      rain: body.daily.precipitation_sum[i] ?? 0,
    })),
  };
}

export function briefWeather(input: {
  place: string;
  temp: number;
  feels: number;
  condition: string;
  wind: number;
  rainChance: number;
  question?: string;
}): { text: string; source: "rules" } {
  const base = ruleBrief(input);
  const q = input.question?.trim();
  if (!q) return { text: base, source: "rules" };
  return {
    text: `${base} About your question (“${q}”): use the current numbers above and the rain chance to decide.`,
    source: "rules",
  };
}
