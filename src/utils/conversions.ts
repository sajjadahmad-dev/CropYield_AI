export function kgPerAcre(tonsPerHectare: number) {
  return (tonsPerHectare * 1000) / 2.471;
}

export function mannPerAcre(kgPerAcreValue: number) {
  return kgPerAcreValue / 40;
}

export function areaHectares(areaAcres: number) {
  return areaAcres / 2.471;
}

export function estimatedProductionTons(yieldTpha: number, areaAcres: number) {
  return yieldTpha * areaHectares(areaAcres);
}

export function estimatedProductionMann(tons: number) {
  return (tons * 1000) / 40;
}

export function yieldCategory(yieldTpha: number) {
  if (yieldTpha < 2) return "Low";
  if (yieldTpha <= 4) return "Moderate";
  if (yieldTpha <= 6) return "High";
  return "Excellent";
}
