export interface AuthSession {
  accessToken: string;
  username: string;
  roles: string[];
  parcelIds: string[];
}

export interface GeoJsonPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface Farm {
  id: string;
  name: string;
  region: string;
  ownerId: string;
}

export interface Parcel {
  id: string;
  farmId: string;
  farmName: string;
  region: string;
  ownerId: string;
  name: string;
  areaHa: number;
  geometry: GeoJsonPolygon | null;
  centroidLat: number;
  centroidLon: number;
  variety: string;
  ageYears: number;
  irrigationMode: "RAINFED" | "DRIP" | "SURFACE" | "MIXED";
  treeCount: number;
  treeDensityPerHa: number;
}

export interface Harvest {
  id: string;
  parcelId: string;
  campaign: number;
  harvestDate: string;
  quantityKg: number;
  areaHa: number;
  yieldKgHa: number;
  status: "DECLARED" | "VALIDATED" | "REJECTED";
  declaredBy: string;
  validatedAt: string | null;
  rejectionReason: string | null;
}

export interface ShapItem {
  featureName: string;
  shapValue: number;
}

export interface Forecast {
  requestId: string;
  forecastId: string | null;
  parcelId: string;
  campaign: number;
  forecastDate: string;
  featureSetId: string;
  datasetVersion: string;
  modelVersion: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  estimateKgHa: number | null;
  lowerKgHa: number | null;
  upperKgHa: number | null;
  confidence: number | null;
  resultUri: string | null;
  durationMs: number | null;
  disclaimer: string;
  errorCode: string | null;
  createdAt: string;
  explanations: ShapItem[];
}

export interface PlanItem {
  id: string;
  parcelId: string;
  region: string;
  areaHa: number;
  plannedDate: string;
  expectedKg: number;
  actualKg: number | null;
  gapPct: number | null;
}

export interface Scenario {
  id: string;
  campaign: number;
  type: "PRUDENT" | "MEDIAN" | "OPTIMISTIC";
  totalKg: number;
  laborNeeds: number;
  logistics: string;
  plans: PlanItem[];
}

export interface CampaignPlan {
  campaign: number;
  scenarios: Scenario[];
  regionalBiasPct: Record<string, number>;
}

export interface NotificationItem {
  id: string;
  userId: string;
  parcelId: string;
  type: "FORECAST_READY" | "PLAN_GAP" | "MISSING_DATA";
  message: string;
  status: "UNREAD" | "READ";
  createdAt: string;
}

export interface ExperimentsReport {
  generated_at: string;
  dataset_version: string;
  dataset_rows: number;
  best_model: string;
  model_version: string;
  deployment_approved: boolean;
  deployment_gate_failures: string[];
  conformal_cqr_margin_kg_ha: number;
  target_confidence: number;
  model_comparison: Record<string, Record<string, number>>;
  inter_region_test: Record<string, number | string>;
  horizon_comparison: Record<string, Record<string, number>>;
  ablation_study: Record<string, Record<string, number>>;
  history_dependency: Record<string, Record<string, number>>;
  bias_analysis: Record<string, Record<string, Record<string, number>>>;
  global_shap_importance: Record<string, number>;
}
