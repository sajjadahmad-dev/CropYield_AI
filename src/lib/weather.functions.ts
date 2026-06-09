import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const weatherInputSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
});

export const getCurrentWeather = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => weatherInputSchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY || process.env.VITE_OPENWEATHER_API_KEY;
    if (!OPENWEATHER_API_KEY) {
      console.warn("[Weather] OpenWeather API key is not configured");
      throw new Error("Weather service is not configured. Please contact support.");
    }

    try {
      console.log("[Weather] Fetching weather data for coordinates:", data.latitude, data.longitude);
      const url = new URL("https://api.openweathermap.org/data/2.5/weather");
      url.searchParams.set("lat", String(data.latitude));
      url.searchParams.set("lon", String(data.longitude));
      url.searchParams.set("units", "metric");
      url.searchParams.set("appid", OPENWEATHER_API_KEY);

      const res = await fetch(url.toString());
      if (!res.ok) {
        const text = await res.text();
        console.error("[Weather] API Error:", res.status, text);
        throw new Error(`Weather API error: ${res.status}`);
      }

      const payload = await res.json();
      const weather = Array.isArray(payload.weather) ? payload.weather[0] : null;
      const rain = payload.rain ?? {};
      const rainfall = typeof rain["1h"] === "number" ? rain["1h"] : typeof rain["3h"] === "number" ? rain["3h"] : 0;

      const result = {
        city: payload.name ?? null,
        temperature: Number(payload.main?.temp ?? 0),
        humidity: Number(payload.main?.humidity ?? 0),
        rainfall: Number(rainfall),
        status: typeof weather?.description === "string" ? weather.description : "Clear",
        updatedAt: new Date().toISOString(),
      };
      
      console.log("[Weather] Successfully fetched weather for", result.city);
      return result;
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error("[Weather] Fetch failed:", errMsg);
      throw new Error(`Failed to fetch weather: ${errMsg}`);
    }
  });
