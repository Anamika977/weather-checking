export type Condition = {
  label: string;
  group: "clear" | "cloud" | "fog" | "rain" | "snow" | "storm";
};

const TABLE: Record<number, Condition> = {
  0: { label: "Clear", group: "clear" },
  1: { label: "Mainly clear", group: "clear" },
  2: { label: "Partly cloudy", group: "cloud" },
  3: { label: "Overcast", group: "cloud" },
  45: { label: "Fog", group: "fog" },
  48: { label: "Rime fog", group: "fog" },
  51: { label: "Light drizzle", group: "rain" },
  53: { label: "Drizzle", group: "rain" },
  55: { label: "Heavy drizzle", group: "rain" },
  61: { label: "Light rain", group: "rain" },
  63: { label: "Rain", group: "rain" },
  65: { label: "Heavy rain", group: "rain" },
  71: { label: "Light snow", group: "snow" },
  73: { label: "Snow", group: "snow" },
  75: { label: "Heavy snow", group: "snow" },
  77: { label: "Snow grains", group: "snow" },
  80: { label: "Rain showers", group: "rain" },
  81: { label: "Heavy showers", group: "rain" },
  82: { label: "Violent showers", group: "rain" },
  85: { label: "Snow showers", group: "snow" },
  86: { label: "Heavy snow showers", group: "snow" },
  95: { label: "Thunderstorm", group: "storm" },
  96: { label: "Thunderstorm with hail", group: "storm" },
  99: { label: "Severe thunderstorm", group: "storm" },
};

export function describeCode(code: number): Condition {
  return TABLE[code] ?? { label: "Unknown", group: "cloud" };
}

export function compass(degrees: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(degrees / 45) % 8] ?? "N";
}

export function ruleBrief(input: {
  place: string;
  temp: number;
  feels: number;
  condition: string;
  wind: number;
  rainChance: number;
}): string {
  const coat =
    input.feels < 8
      ? "Dress warm — it will feel cold."
      : input.feels > 28
        ? "Heat is the main risk. Shade and water matter more than a jacket."
        : "A light layer is enough for most of the day.";
  const wet =
    input.rainChance >= 50
      ? `Rain is likely (about ${input.rainChance}% at the wettest hour).`
      : input.rainChance >= 20
        ? `A shower is possible (${input.rainChance}% peak chance).`
        : "Rain looks unlikely.";
  const wind =
    input.wind >= 35
      ? `Wind is strong at ${Math.round(input.wind)} km/h.`
      : `Wind is moderate at ${Math.round(input.wind)} km/h.`;
  return `${input.place} is ${input.condition.toLowerCase()} at ${Math.round(input.temp)}°, feeling like ${Math.round(input.feels)}°. ${wet} ${wind} ${coat}`;
}
