import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCropOptionsFromPython, getPredictionFromPython } from "@/models/python-model.server";
import { estimatedProductionMann, estimatedProductionTons, kgPerAcre, mannPerAcre, yieldCategory } from "@/utils/conversions";

const DEFAULT_CROPS = ["Wheat", "Rice", "Maize", "Sugarcane", "Cotton(lint)", "Potato", "Onion", "Gram"];

const inputSchema = z.object({
  crop: z.string().min(1),
  state: z.string().optional(),
  area: z.number().positive().max(10000),
  temperature: z.number().min(-10).max(60),
  rainfall: z.number().min(0).max(5000),
  humidity: z.number().min(0).max(100),
  nitrogen: z.number().min(0).max(300),
  phosphorus: z.number().min(0).max(300),
  potassium: z.number().min(0).max(300),
  ph: z.number().min(0).max(14),
});

type PredictionInput = z.infer<typeof inputSchema>;

type PredictionResult = {
  predicted_yield_ton_per_hectare: number;
  kg_per_acre: number;
  mann_per_acre: number;
  estimated_production_tons: number;
  estimated_production_mann: number;
  yield_category: string;
};

const CROP_PROFILES: Record<string, {
  base: number;
  temp: [number, number];
  rain: [number, number];
  humidity: [number, number];
  n: [number, number];
  p: [number, number];
  k: [number, number];
  ph: [number, number];
}> = {
  Wheat:     { base: 3.5,  temp: [15, 22], rain: [400, 750],   humidity: [50, 70], n: [100, 150], p: [50, 80],  k: [40, 80],  ph: [6.0, 7.5] },
  Rice:      { base: 4.5,  temp: [22, 32], rain: [1000, 2000], humidity: [70, 90], n: [120, 180], p: [50, 80],  k: [50, 80],  ph: [5.5, 7.0] },
  Maize:     { base: 5.0,  temp: [20, 30], rain: [600, 1100],  humidity: [55, 75], n: [120, 180], p: [60, 90],  k: [50, 80],  ph: [5.8, 7.0] },
  Sugarcane: { base: 65.0, temp: [22, 32], rain: [1200, 1800], humidity: [65, 85], n: [150, 250], p: [70, 100], k: [80, 120], ph: [6.0, 7.5] },
  "Cotton(lint)": { base: 2.5,  temp: [24, 32], rain: [600, 1200],  humidity: [50, 75], n: [100, 160], p: [50, 80],  k: [60, 100], ph: [6.0, 7.5] },
  Potato:    { base: 22.0, temp: [15, 22], rain: [500, 800],   humidity: [60, 80], n: [120, 180], p: [80, 120], k: [100, 150], ph: [5.5, 6.5] },
  Onion:     { base: 18.0, temp: [15, 25], rain: [350, 700],   humidity: [55, 75], n: [100, 150], p: [50, 80],  k: [60, 100], ph: [6.0, 7.5] },
  Gram:      { base: 1.4,  temp: [18, 28], rain: [400, 700],   humidity: [45, 65], n: [20, 40],   p: [40, 60],  k: [20, 40],  ph: [6.0, 7.5] },
};

function fit(value: number, range: [number, number]): number {
  const mid = (range[0] + range[1]) / 2;
  const halfWidth = (range[1] - range[0]) / 2 || 1;
  const z = (value - mid) / halfWidth;
  return Math.exp(-(z * z) * 0.9);
}

function fallbackPredict(data: PredictionInput): PredictionResult {
  const profile = CROP_PROFILES[data.crop] ?? CROP_PROFILES["Wheat"];
  const weights = { temp: 0.18, rain: 0.22, humidity: 0.1, n: 0.18, p: 0.1, k: 0.1, ph: 0.12 };
  const score =
    fit(data.temperature, profile.temp) * weights.temp +
    fit(data.rainfall, profile.rain) * weights.rain +
    fit(data.humidity, profile.humidity) * weights.humidity +
    fit(data.nitrogen, profile.n) * weights.n +
    fit(data.phosphorus, profile.p) * weights.p +
    fit(data.potassium, profile.k) * weights.k +
    fit(data.ph, profile.ph) * weights.ph;

  const multiplier = 0.35 + score * 0.9;
  const yieldTpha = +(profile.base * multiplier).toFixed(2);
  const kgAcre = +kgPerAcre(yieldTpha).toFixed(2);
  const mannAcre = +mannPerAcre(kgAcre).toFixed(2);
  const productionTons = +estimatedProductionTons(yieldTpha, data.area).toFixed(2);
  const productionMann = +estimatedProductionMann(productionTons).toFixed(2);

  return {
    predicted_yield_ton_per_hectare: yieldTpha,
    kg_per_acre: kgAcre,
    mann_per_acre: mannAcre,
    estimated_production_tons: productionTons,
    estimated_production_mann: productionMann,
    yield_category: yieldCategory(yieldTpha),
  };
}

export const predictYield = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inputSchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    try {
      console.log("[PredictYield] Input validation passed for crop:", data.crop);
      const result = await getPredictionFromPython(data);
      console.log("[PredictYield] Prediction successful:", result);
      return result as PredictionResult;
    } catch (pythonError) {
      console.warn("[PredictYield] Python model error:", pythonError instanceof Error ? pythonError.message : String(pythonError));
      
      try {
        console.log("[PredictYield] Falling back to client-side prediction");
        return fallbackPredict(data);
      } catch (fallbackError) {
        console.error("[PredictYield] Fallback prediction failed:", fallbackError);
        throw new Error("Both model and fallback prediction failed. Please try again.");
      }
    }
  });

export const getCropOptions = createServerFn({ method: "POST" })
  .handler(async () => {
    try {
      console.log("[GetCropOptions] Fetching crop options from model");
      const result = await getCropOptionsFromPython();
      if (result && Array.isArray(result.options) && result.options.length > 0) {
        console.log("[GetCropOptions] Retrieved", result.options.length, "crops from model");
        return { options: result.options as string[] };
      }
    } catch (error) {
      console.warn("[GetCropOptions] Failed to load crop options from model:", error instanceof Error ? error.message : String(error));
    }
    console.log("[GetCropOptions] Using default crop options");
    return { options: DEFAULT_CROPS };
  });
