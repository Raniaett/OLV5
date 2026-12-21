"use client";

import { useState } from "react";
import { Sparkles, Info, RefreshCw, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Forecast, Parcel } from "@/lib/types";

interface ForecastPanelProps {
  token: string;
  roles: string[];
  parcels: Parcel[];
  forecasts: Forecast[];
  onRefresh: () => void;
}

export default function ForecastPanel({
  token,
  roles,
  parcels,
  forecasts,
  onRefresh,
}: ForecastPanelProps) {
  const canRequest =
    roles.includes("AGRONOMIST") ||
    roles.includes("DATA_SCIENTIST") ||
    roles.includes("ADMIN");

  const [parcelId, setParcelId] = useState(parcels[0]?.id || "");
  const [campaign, setCampaign] = useState(2026);
  const [forecastDate, setForecastDate] = useState("2026-08-15");
  const [selectedId, setSelectedId] = useState<string | null>(forecasts[0]?.requestId || null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeForecast =
    forecasts.find((f) => f.requestId === selectedId) || forecasts[0] || null;

  function setHorizon(monthsBefore: 6 | 3 | 1) {
    const month = 11 - monthsBefore;
    setForecastDate(`${campaign}-${String(month).padStart(2, "0")}-15`);
  }

  async function handleRequestForecast(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg("Assemblage anti-fuite des features et publication sur RabbitMQ...");
    try {
      const targetParcel = parcelId || parcels[0]?.id;
      const accepted = await apiFetch<{ requestId: string; status: string }>(
        "/api/yield-forecasts",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            parcelId: targetParcel,
            campaign: Number(campaign),
            forecastDate,
          }),
        }
      );
      setSelectedId(accepted.requestId);
      setStatusMsg(`Demande acceptée (202 Accepted) — calcul IA asynchrone en cours...`);

      // Poll until COMPLETED or FAILED (max ~15s)
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const res = await apiFetch<Forecast>(`/api/yield-forecasts/${accepted.requestId}`, token);
        if (res.status !== "PENDING") {
          setStatusMsg(
            res.status === "COMPLETED"
              ? `Prévision prête (${res.estimateKgHa?.toFixed(1)} kg/ha) — modèle ${res.modelVersion}.`
              : `Échec de la prévision : ${res.errorCode}`
          );
          break;
        }
      }
      onRefresh();
    } catch (err) {
      setErrorMsg((err as Error).message);
      setStatusMsg(null);
    } finally {
      setBusy(false);
    }
  }

  const maxAbsShap = activeForecast?.explanations?.length
    ? Math.max(...activeForecast.explanations.map((e) => Math.abs(e.shapValue)), 1)
    : 1;

  return (
    <div className="space-y-6">
      {canRequest && (
        <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-olive-700">
              <Sparkles className="h-5 w-5" />
              Processus P2 — Demander une prévision de rendement
            </h2>
            <div className="flex gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setHorizon(6)}
                className="rounded-md border border-emerald-700/20 bg-olive-50 px-2.5 py-1 hover:bg-olive-100"
              >
                6 mois avant récolte
              </button>
              <button
                type="button"
                onClick={() => setHorizon(3)}
                className="rounded-md border border-emerald-700/20 bg-olive-50 px-2.5 py-1 hover:bg-olive-100"
              >
                3 mois avant récolte
              </button>
              <button
                type="button"
                onClick={() => setHorizon(1)}
                className="rounded-md border border-emerald-700/20 bg-olive-50 px-2.5 py-1 hover:bg-olive-100"
              >
                1 mois avant récolte
              </button>
            </div>
          </div>

          <form onSubmit={handleRequestForecast} className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">Parcelle</label>
              <select
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={parcelId || parcels[0]?.id || ""}
                onChange={(e) => setParcelId(e.target.value)}
              >
                {parcels.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.variety} ({p.irrigationMode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Campagne</label>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={campaign}
                onChange={(e) => setCampaign(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Date de prévision (anti-fuite)
              </label>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={forecastDate}
                onChange={(e) => setForecastDate(e.target.value)}
              />
            </div>
            <div className="md:col-span-4 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Filtre temporel strict &lt; forecastDate sur NASA POWER, Sentinel-2, WaPOR et historique.
              </span>
              <button
                disabled={busy || parcels.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-olive-700 px-4 py-2 text-sm font-medium text-white hover:bg-olive-800 disabled:opacity-50"
              >
                {busy && <RefreshCw className="h-4 w-4 animate-spin" />}
                Lancer la prévision IA
              </button>
            </div>
          </form>

          {statusMsg && (
            <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{statusMsg}</div>
          )}
          {errorMsg && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4" /> {errorMsg}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Forecast List */}
        <div className="rounded-xl border border-emerald-900/10 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-olive-700">Prévisions ({forecasts.length})</h3>
            <button onClick={onRefresh} className="text-xs text-emerald-700 hover:underline">
              Actualiser
            </button>
          </div>
          <div className="max-h-[420px] space-y-2 overflow-y-auto">
            {forecasts.map((f) => {
              const pName = parcels.find((p) => p.id === f.parcelId)?.name || f.parcelId.slice(0, 8);
              const isSelected = activeForecast?.requestId === f.requestId;
              return (
                <button
                  key={f.requestId}
                  onClick={() => setSelectedId(f.requestId)}
                  className={`w-full rounded-lg border p-3 text-left text-xs transition ${
                    isSelected
                      ? "border-amber-500 bg-amber-50/50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{pName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        f.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800"
                          : f.status === "FAILED"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-500">
                    Campagne {f.campaign} • Date: {f.forecastDate}
                  </div>
                  {f.estimateKgHa != null && (
                    <div className="mt-1 font-bold text-olive-700">
                      {f.estimateKgHa.toFixed(0)} kg/ha{" "}
                      <span className="font-normal text-slate-500">
                        [{f.lowerKgHa?.toFixed(0)} – {f.upperKgHa?.toFixed(0)}]
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
            {forecasts.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">
                Aucune prévision disponible. Lancez une demande ci-dessus.
              </p>
            )}
          </div>
        </div>

        {/* Selected Forecast Detail + Conformal Interval + SHAP */}
        <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm lg:col-span-2">
          {activeForecast ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                <div>
                  <h3 className="text-base font-bold text-olive-700">
                    Détail Prévision & Explicabilité SHAP
                  </h3>
                  <p className="text-xs text-slate-500">
                    Modèle: <strong>{activeForecast.modelVersion}</strong> • Dataset:{" "}
                    <strong>{activeForecast.datasetVersion}</strong> • Durée:{" "}
                    {activeForecast.durationMs ?? "—"} ms
                  </p>
                </div>
                <span className="rounded-md bg-olive-50 px-2.5 py-1 text-xs font-medium text-olive-700">
                  Confiance conforme: {Math.round((activeForecast.confidence ?? 0.9) * 100)}%
                </span>
              </div>

              {activeForecast.status === "COMPLETED" && activeForecast.estimateKgHa != null ? (
                <>
                  {/* Estimate & Prediction Interval Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-slate-50 p-3 text-center">
                      <div className="text-xs text-slate-500">Borne prudente (5%)</div>
                      <div className="text-lg font-bold text-slate-700">
                        {activeForecast.lowerKgHa?.toFixed(0)} kg/ha
                      </div>
                    </div>
                    <div className="rounded-lg bg-olive-700 p-3 text-center text-white">
                      <div className="text-xs text-emerald-100">Estimation médiane</div>
                      <div className="text-2xl font-bold">
                        {activeForecast.estimateKgHa.toFixed(0)} kg/ha
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3 text-center">
                      <div className="text-xs text-slate-500">Borne optimiste (95%)</div>
                      <div className="text-lg font-bold text-slate-700">
                        {activeForecast.upperKgHa?.toFixed(0)} kg/ha
                      </div>
                    </div>
                  </div>

                  {/* SHAP Horizontal Bar Chart */}
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-slate-700">
                      Variables explicatives SHAP (impact en kg/ha)
                    </h4>
                    <div className="space-y-2">
                      {activeForecast.explanations.map((item) => {
                        const pct = Math.min(100, (Math.abs(item.shapValue) / maxAbsShap) * 100);
                        const positive = item.shapValue >= 0;
                        return (
                          <div key={item.featureName} className="grid grid-cols-12 items-center gap-2 text-xs">
                            <span className="col-span-4 truncate font-mono text-slate-700">
                              {item.featureName}
                            </span>
                            <div className="col-span-6 h-4 rounded bg-slate-100">
                              <div
                                className={`h-4 rounded ${positive ? "bg-emerald-600" : "bg-rose-500"}`}
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                            <span
                              className={`col-span-2 text-right font-semibold ${
                                positive ? "text-emerald-700" : "text-rose-600"
                              }`}
                            >
                              {positive ? "+" : ""}
                              {item.shapValue.toFixed(1)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mandatory BNF8 Non-Guarantee Disclaimer */}
                  <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{activeForecast.disclaimer}</span>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center text-sm text-slate-500">
                  Statut actuel : <strong>{activeForecast.status}</strong>{" "}
                  {activeForecast.errorCode && `(${activeForecast.errorCode})`}
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-400">
              Sélectionnez une prévision pour afficher son intervalle et ses valeurs SHAP.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
