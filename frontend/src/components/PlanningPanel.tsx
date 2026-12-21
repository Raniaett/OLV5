"use client";

import { useState } from "react";
import { CalendarRange, Truck, Users, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { CampaignPlan, Forecast, Parcel } from "@/lib/types";

interface PlanningPanelProps {
  token: string;
  roles: string[];
  parcels: Parcel[];
  forecasts: Forecast[];
  campaignPlan: CampaignPlan | null;
  campaign: number;
  onChangeCampaign: (c: number) => void;
  onRefresh: (c: number) => void;
}

export default function PlanningPanel({
  token,
  roles,
  parcels,
  forecasts,
  campaignPlan,
  campaign,
  onChangeCampaign,
  onRefresh,
}: PlanningPanelProps) {
  const canGenerate = roles.includes("AGRONOMIST") || roles.includes("ADMIN");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleGenerateScenarios() {
    setBusy(true);
    setMsg(null);
    try {
      const parcelInputs = parcels.map((p) => {
        const fc = forecasts.find(
          (f) => f.parcelId === p.id && f.campaign === campaign && f.status === "COMPLETED" && f.estimateKgHa
        );
        const est = fc?.estimateKgHa ?? (p.irrigationMode === "DRIP" ? 4100 : 2500);
        return {
          parcelId: p.id,
          region: p.region,
          areaHa: p.areaHa,
          estimateKgHa: est,
          lowerKgHa: fc?.lowerKgHa ?? Math.round(est * 0.84),
          upperKgHa: fc?.upperKgHa ?? Math.round(est * 1.16),
          plannedDate: `${campaign}-11-15`,
        };
      });

      await apiFetch("/api/scenarios", token, {
        method: "POST",
        body: JSON.stringify({ campaign, parcels: parcelInputs }),
      });
      setMsg(`Scénarios PRUDENT / MÉDIAN / OPTIMISTE générés pour la campagne ${campaign}.`);
      onRefresh(campaign);
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-olive-700">
            <CalendarRange className="h-5 w-5" />
            Processus P3 — Planification & Suivi Prévision / Réalisé
          </h2>
          <p className="text-xs text-slate-500">
            Scénarios prudent, médian et optimiste, besoins en main-d&apos;œuvre, logistique et détection d&apos;écarts (&gt; 15%).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="number"
            className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
            value={campaign}
            onChange={(e) => {
              const c = Number(e.target.value);
              onChangeCampaign(c);
              onRefresh(c);
            }}
          />
          {canGenerate && (
            <button
              disabled={busy || parcels.length === 0}
              onClick={handleGenerateScenarios}
              className="inline-flex items-center gap-2 rounded-lg bg-olive-700 px-4 py-2 text-sm font-medium text-white hover:bg-olive-800 disabled:opacity-50"
            >
              {busy && <RefreshCw className="h-4 w-4 animate-spin" />}
              Générer les 3 scénarios
            </button>
          )}
        </div>
      </div>

      {msg && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{msg}</div>}

      {campaignPlan ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {campaignPlan.scenarios.map((sc) => (
              <div
                key={sc.id}
                className={`rounded-xl border p-5 shadow-sm ${
                  sc.type === "MEDIAN"
                    ? "border-olive-600 bg-olive-700 text-white"
                    : "border-emerald-900/10 bg-white"
                }`}
              >
                <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  Scénario {sc.type}
                </div>
                <div className="mt-1 text-2xl font-bold">
                  {(sc.totalKg / 1000).toFixed(1)} tonnes
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0" />
                    <span>Main-d&apos;œuvre : <strong>{sc.laborNeeds} ouvriers</strong></span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{sc.logistics}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Regional Bias */}
          {Object.keys(campaignPlan.regionalBiasPct || {}).length > 0 && (
            <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-olive-700">
                Biais Prévision vs Réalisé par Région (Scénario Médian)
              </h3>
              <div className="flex flex-wrap gap-3">
                {Object.entries(campaignPlan.regionalBiasPct).map(([region, bias]) => (
                  <div key={region} className="rounded-lg bg-olive-50 px-4 py-2 text-xs">
                    <div className="text-slate-500">{region}</div>
                    <div className={`text-base font-bold ${Math.abs(bias) > 15 ? "text-rose-600" : "text-olive-700"}`}>
                      {bias > 0 ? "+" : ""}{bias.toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Parcel Plans Table (Median Scenario) */}
          <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-olive-700">
              Suivi par parcelle — Scénario Médian (Campagne {campaign})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-olive-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Parcelle</th>
                    <th className="px-3 py-2">Région</th>
                    <th className="px-3 py-2">Date prévue</th>
                    <th className="px-3 py-2">Attendu (kg)</th>
                    <th className="px-3 py-2">Réalisé (kg)</th>
                    <th className="px-3 py-2">Écart (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(campaignPlan.scenarios.find((s) => s.type === "MEDIAN")?.plans || []).map((pl) => {
                    const pName = parcels.find((p) => p.id === pl.parcelId)?.name || pl.parcelId.slice(0, 8);
                    return (
                      <tr key={pl.id}>
                        <td className="px-3 py-2 font-medium">{pName}</td>
                        <td className="px-3 py-2">{pl.region}</td>
                        <td className="px-3 py-2">{pl.plannedDate}</td>
                        <td className="px-3 py-2">{pl.expectedKg.toLocaleString()}</td>
                        <td className="px-3 py-2">
                          {pl.actualKg != null ? pl.actualKg.toLocaleString() : "En attente"}
                        </td>
                        <td className="px-3 py-2 font-semibold">
                          {pl.gapPct != null ? (
                            <span className={Math.abs(pl.gapPct) > 15 ? "text-rose-600" : "text-emerald-700"}>
                              {pl.gapPct > 0 ? "+" : ""}{pl.gapPct.toFixed(1)}%
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
          Aucun scénario généré pour la campagne {campaign}. Cliquez sur &laquo; Générer les 3 scénarios &raquo;.
        </div>
      )}
    </div>
  );
}
