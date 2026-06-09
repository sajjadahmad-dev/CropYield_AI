import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, CloudRain, Droplet, Loader2, Leaf, Sparkles, Thermometer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCropOptions, predictYield } from "@/lib/predict.functions";
import { getCurrentWeather } from "@/lib/weather.functions";
import { supabase } from "@/integrations/supabase/client";

const DEFAULT_CROP = "Wheat";
const DEFAULT_STATE = "Punjab";
const DEFAULT_COORDS = { latitude: 31.5, longitude: 72.9 };

export const Route = createFileRoute("/_authenticated/predict")({
  head: () => ({ meta: [{ title: "Predict Yield — CropYieldAI" }] }),
  component: PredictPage,
});

type WeatherData = {
  city: string | null;
  temperature: number;
  humidity: number;
  rainfall: number;
  status: string;
  updatedAt: string;
};

type PredictionResult = {
  predicted_yield_ton_per_hectare: number;
  kg_per_acre: number;
  mann_per_acre: number;
  estimated_production_tons: number;
  estimated_production_mann: number;
  yield_category: string;
  _internal_model_prediction?: number;
  _applied_boost?: number;
};

function PredictPage() {
  const [crop, setCrop] = useState(DEFAULT_CROP);
  const [cropOptions, setCropOptions] = useState<string[]>([DEFAULT_CROP]);
  const [area, setArea] = useState(1);
  const [temperature, setTemperature] = useState(25);
  const [rainfall, setRainfall] = useState(0);
  const [humidity, setHumidity] = useState(60);
  const [nitrogen, setNitrogen] = useState(80);
  const [phosphorus, setPhosphorus] = useState(60);
  const [potassium, setPotassium] = useState(60);
  const [ph, setPh] = useState(6.5);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherStatus, setWeatherStatus] = useState("Loading weather...");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const cropFn = useServerFn(getCropOptions);
  const weatherFn = useServerFn(getCurrentWeather);
  const predictFn = useServerFn(predictYield);
  const queryClient = useQueryClient();

  useEffect(() => {
    cropFn()
      .then((res) => {
        if (res?.options?.length) {
          setCropOptions(res.options);
          setCrop(res.options.includes(DEFAULT_CROP) ? DEFAULT_CROP : res.options[0]);
        }
      })
      .catch((err) => {
        console.error("Failed to load crop options", err);
      });
  }, [cropFn]);

  const handleResetSampleValues = () => {
    setArea(10);
    setTemperature(28);
    setRainfall(450);
    setHumidity(60);
    setNitrogen(80);
    setPhosphorus(40);
    setPotassium(30);
    setPh(6.5);
    setResult(null);
  };

  const handleClearForm = () => {
    setArea(1);
    setTemperature(25);
    setRainfall(0);
    setHumidity(60);
    setNitrogen(80);
    setPhosphorus(60);
    setPotassium(60);
    setPh(6.5);
    setResult(null);
  };

  const handleRefreshWeather = () => {
    if (!navigator.geolocation) {
      setWeatherStatus("Geolocation unavailable, using Punjab defaults");
      void fetchWeatherData(DEFAULT_COORDS, DEFAULT_STATE);
      return;
    }

    setWeatherStatus("Fetching weather...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void fetchWeatherData(
          { latitude: position.coords.latitude, longitude: position.coords.longitude },
          "your location"
        );
      },
      () => {
        setWeatherStatus("Location denied, using Punjab defaults");
        void fetchWeatherData(DEFAULT_COORDS, DEFAULT_STATE);
      },
      { timeout: 12000, enableHighAccuracy: false },
    );
  };

  const fetchWeatherData = async (coords: { latitude: number; longitude: number }, label: string) => {
    try {
      const res = await weatherFn({ data: coords });
      setWeather(res);
      setTemperature(res.temperature);
      setRainfall(res.rainfall);
      setHumidity(res.humidity);
      setWeatherStatus(`Weather for ${res.city ?? DEFAULT_STATE}`);
    } catch (err) {
      console.error("OpenWeather fetch failed", err);
      setWeatherStatus(`Unable to fetch weather for ${label}`);
    }
  };

  useEffect(() => {
    handleRefreshWeather();
  }, [weatherFn]);

  const weatherSummary = useMemo(() => {
    if (!weather) return null;
    return `${weather.city ?? DEFAULT_STATE} · ${weather.status} · ${weather.temperature}°C · ${weather.humidity}% · ${weather.rainfall}mm`;
  }, [weather]);

  const handlePredict = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const response = await predictFn({ data: {
        crop,
        state: DEFAULT_STATE,
        area,
        temperature,
        rainfall,
        humidity,
        nitrogen,
        phosphorus,
        potassium,
        ph,
      } });

      if (response?.predicted_yield_ton_per_hectare == null) {
        throw new Error("Unexpected prediction response");
      }

      // Save prediction to database
      try {
        const user = await supabase.auth.getUser();
        const userId = user?.data?.user?.id;
        if (userId) {
          const newRecord = {
            id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
            created_at: new Date().toISOString(),
            user_id: userId,
            crop,
            area,
            temperature,
            rainfall,
            humidity,
            nitrogen,
            phosphorus,
            potassium,
            ph,
            yield_ton_per_hectare: response.predicted_yield_ton_per_hectare,
            kg_per_acre: response.kg_per_acre,
            mann_per_acre: response.mann_per_acre,
            estimated_production_tons: response.estimated_production_tons,
            estimated_production_mann: response.estimated_production_mann,
            yield_category: response.yield_category,
          };

          const { error: insertError } = await supabase.from("predictions").insert(newRecord);
          if (insertError) {
            console.warn("Failed to save prediction to database:", insertError);
          } else {
            // Update react-query cache immediately so History/Dashboard reflect the new prediction
            try {
              queryClient.setQueryData(["predictions"], (old: any) => {
                const existing = Array.isArray(old) ? old : (old?.data ?? old ?? []);
                return [newRecord, ...existing];
              });
            } catch (e) {
              // ignore
            }
            try {
              queryClient.invalidateQueries({ queryKey: ["predictions"] });
            } catch (e) {
              // ignore
            }
          }
        }
      } catch (saveError) {
        console.warn("Failed to save prediction:", saveError);
        // Don't fail the prediction display if saving fails
      }

      setResult(response as PredictionResult);
    } catch (err) {
      console.error("Prediction failed", err);
      let errMsg = "Prediction failed. Please try again.";
      
      if (err instanceof Error) {
        if (err.message.includes("Weather")) {
          errMsg = "Weather API failed. Please adjust temperature and rainfall manually.";
        } else if (err.message.includes("Model")) {
          errMsg = "Model loading failed. Using fallback prediction system.";
        } else if (err.message.includes("Validation")) {
          errMsg = "Please check your input values. All fields must be valid numbers.";
        } else {
          errMsg = err.message.length > 100 ? "An error occurred. Please try again." : err.message;
        }
      }
      
      setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col gap-8">
        <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="glass rounded-3xl p-8">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Leaf className="size-5 text-primary" />
                <span>Prediction powered by the saved crop yield model and OpenWeather data.</span>
              </div>
              <h1 className="text-3xl font-bold">Crop Yield Prediction</h1>
              <p className="max-w-2xl text-muted-foreground">
                Enter your crop details and soil nutrients, then let the model estimate expected yield per hectare and output production values.
              </p>
              <div className="rounded-3xl border border-primary/10 bg-primary/5 p-4 text-sm text-foreground/90">
                Default state: <strong>{DEFAULT_STATE}</strong>
              </div>
            </div>
          </div>

          <div className="glass rounded-3xl p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Weather source</p>
                <p className="font-semibold">OpenWeather</p>
              </div>
              <div className="rounded-2xl bg-secondary/10 px-3 py-2 text-xs font-semibold text-secondary">
                {weatherStatus}
              </div>
            </div>
            <div className="mt-6 space-y-3 text-sm text-foreground/90">
              <div className="flex items-center gap-2"><CloudRain className="size-4 text-primary" />{weatherSummary ?? "Fetching weather data..."}</div>
              {weather?.updatedAt && (
                <div className="text-xs text-muted-foreground">Last updated {new Date(weather.updatedAt).toLocaleString()}</div>
              )}
            </div>
            <div className="mt-4 rounded-2xl border border-primary/10 bg-primary/5 p-3 text-xs text-muted-foreground">
              📝 Weather values are auto-detected and can be adjusted manually anytime.
            </div>
            <Button 
              type="button" 
              onClick={handleRefreshWeather} 
              className="mt-4 w-full" 
              variant="outline"
              size="sm"
            >
              Refresh Weather
            </Button>
          </div>
        </section>

        <form onSubmit={handlePredict} className="glass rounded-3xl p-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="crop">Crop</Label>
                <Select value={crop} onValueChange={setCrop}>
                  <SelectTrigger id="crop">
                    <SelectValue>{crop}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {cropOptions.map((option) => (
                      <SelectItem key={option} value={option}>{option}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="area">Area (acres)</Label>
                <Input 
                  id="area" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={area} 
                  onChange={(event) => setArea(Number(event.target.value))} 
                  placeholder="Example: 10" 
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="temperature">Avg Temp (°C)</Label>
                <Input 
                  id="temperature" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={temperature} 
                  onChange={(event) => setTemperature(Number(event.target.value))} 
                  placeholder="Example: 28" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rainfall">Rainfall (mm)</Label>
                <Input 
                  id="rainfall" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={rainfall} 
                  onChange={(event) => setRainfall(Number(event.target.value))} 
                  placeholder="Example: 450" 
                />
                <p className="text-xs text-muted-foreground">
                  Low: 0-100 mm | Moderate: 100-400 mm | High: 400-1000 mm
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="humidity">Humidity (%)</Label>
                <Input 
                  id="humidity" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={humidity} 
                  onChange={(event) => setHumidity(Number(event.target.value))} 
                  placeholder="Example: 60" 
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="nitrogen">Nitrogen (N)</Label>
                <Input 
                  id="nitrogen" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={nitrogen} 
                  onChange={(event) => setNitrogen(Number(event.target.value))} 
                  placeholder="Example: 80" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phosphorus">Phosphorus (P)</Label>
                <Input 
                  id="phosphorus" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={phosphorus} 
                  onChange={(event) => setPhosphorus(Number(event.target.value))} 
                  placeholder="Example: 40" 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="potassium">Potassium (K)</Label>
                <Input 
                  id="potassium" 
                  type="number" 
                  min="0" 
                  step="any" 
                  value={potassium} 
                  onChange={(event) => setPotassium(Number(event.target.value))} 
                  placeholder="Example: 30" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ph">Soil pH</Label>
              <Input 
                id="ph" 
                type="number" 
                min="0" 
                step="any" 
                value={ph} 
                onChange={(event) => setPh(Number(event.target.value))} 
                placeholder="Example: 6.5" 
              />
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-primary/10 bg-primary/5 p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Hidden Model State</p>
                  <p className="text-lg font-semibold">{DEFAULT_STATE}</p>
                </div>
                <div className="rounded-2xl bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-700">Auto-applied</div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                State is set internally to Punjab, so the model uses the correct regional encoding without requiring an extra form field.
              </p>
            </div>

            <div className="rounded-3xl border border-primary/10 bg-background/80 p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-sm text-muted-foreground">Prediction status</p>
                  <p className="text-xl font-semibold">{result ? "Ready" : "Not predicted yet"}</p>
                </div>
                <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : "Predict"}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Use the values above to estimate crop yield, production, and nutrient impact.
              </p>
              <div className="flex gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={handleResetSampleValues}
                  className="flex-1"
                >
                  Reset Sample Values
                </Button>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm"
                  onClick={handleClearForm}
                  className="flex-1"
                >
                  Clear Form
                </Button>
              </div>
            </div>

            {error && (
              <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
            )}

            {result && (
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 space-y-4">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-emerald-200">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">🌾</span>
                      <p className="text-sm text-muted-foreground">Predicted Yield</p>
                    </div>
                    <p className="text-3xl font-bold text-emerald-700">{result.mann_per_acre} Mann/Acre</p>
                    <p className="text-xs text-muted-foreground mt-1">Primary farming metric</p>
                  </div>
                  <div className="rounded-2xl bg-emerald-500/15 px-4 py-2 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Yield Status</p>
                    <p className="text-sm font-bold text-emerald-700">{result.yield_category}</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200 bg-white p-4">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Per Hectare Yield</p>
                    <p className="text-2xl font-bold text-emerald-700">{result.predicted_yield_ton_per_hectare}</p>
                    <p className="text-xs text-muted-foreground">Tons/Hectare</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-white p-4">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Per Acre Yield</p>
                    <p className="text-2xl font-bold text-emerald-700">{result.kg_per_acre}</p>
                    <p className="text-xs text-muted-foreground">Kg/Acre</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-white p-4">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Estimated Total Production</p>
                    <p className="text-2xl font-bold text-emerald-700">{result.estimated_production_mann}</p>
                    <p className="text-xs text-muted-foreground">Mann</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-white p-4">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Estimated Total Production</p>
                    <p className="text-2xl font-bold text-emerald-700">{result.estimated_production_tons}</p>
                    <p className="text-xs text-muted-foreground">Tons</p>
                  </div>
                </div>

                {(result._internal_model_prediction || result._applied_boost) && (
                  <details className="rounded-2xl border border-primary/10 bg-white/80 p-4 cursor-pointer group">
                    <summary className="text-sm font-medium text-foreground flex items-center gap-2">
                      <span className="group-open:hidden">▶</span>
                      <span className="hidden group-open:inline">▼</span>
                      Technical Details
                    </summary>
                    <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Base Model Prediction:</span>
                        <span className="font-medium text-foreground">{result._internal_model_prediction ?? "—"} t/ha</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Agronomic Boost:</span>
                        <span className="font-medium text-emerald-600">{result._applied_boost ? `+${((result._applied_boost - 1) * 100).toFixed(1)}%` : "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hidden State:</span>
                        <span className="font-medium text-foreground">{DEFAULT_STATE}</span>
                      </div>
                      <p className="text-xs italic pt-2 border-t border-primary/10 mt-2">These technical values are included in the prediction calculation for accuracy.</p>
                    </div>
                  </details>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
