"use client";

import { useState } from "react";
import { FlaskConical, ShieldCheck, ShieldAlert, Play } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { ExperimentsReport } from "@/lib/types";

interface ExperimentsPanelProps {
  token: string;
  roles: string[];
  report: ExperimentsReport | null;
  onRefresh: () => void;
}

export default function ExperimentsPanel({ token, roles, report, onRefresh }: ExperimentsPanelProps) {
  const canTrain = roles.includes("DATA_SCIENTIST") || roles.includes("ADMIN");
  const [trainingMsg, setTrainingMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function triggerFullTrain() {
    setBusy(true);
    setTrainingMsg(null);
    try {
      await apiFetch("/api/ml/train", token, {
        method: "POST",
        body: JSON.stringify({ fast_mode: false, allow_live_fetch: true }),
      });
      setTrainingMsg("Entraînement complet (Optuna + CatBoost + PyTorch MLP + MLflow) lancé en arrière-plan.");
    } catch (err) {
      setTrainingMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!report) {
    return (
      <div className="rounded-xl border border-emerald-900/10 bg-white p-8 text-center text-sm text-slate-500">
        Rapport d&apos;expérimentations indisponible. Vérifiez que <code>yield-ml-worker</code> est démarré.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-olive-700">
            <FlaskConical className="h-5 w-5" />
            Protocole Scientifique ML — {report.model_version}
          </h2>
          <p className="text-xs text-slate-500">
            Dataset: {report.dataset_version} ({report.dataset_rows} lignes parcelle×campagne) • Marge conforme CQR: ±{report.conformal_cqr_margin_kg_ha} kg/ha
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              report.deployment_approved
                ? "bg-emerald-100 text-emerald-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            {report.deployment_approved ? (
              <><ShieldCheck className="h-4 w-4" /> Déploiement Approuvé</>
            ) : (
              <><ShieldAlert className="h-4 w-4" /> Seuil Non Atteint</>
            )}
          </span>
          {canTrain && (
            <button
              disabled={busy}
              onClick={triggerFullTrain}
              className="inline-flex items-center gap-1.5 rounded-lg bg-olive-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-olive-800 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" /> Lancer Optuna + MLP
            </button>
          )}
          <button onClick={onRefresh} className="text-xs font-medium text-olive-700 hover:underline">
            Actualiser
          </button>
        </div>
      </div>

      {trainingMsg && <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{trainingMsg}</div>}

      {/* Model Comparison Table */}
      <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-olive-700">
          Comparaison des modèles (split chronologique — qualité prédictive & coût)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-olive-50 uppercase text-slate-600">
              <tr>
                <th className="px-3 py-2">Modèle</th>
                <th className="px-3 py-2">MAE (kg/ha)</th>
                <th className="px-3 py-2">RMSE (kg/ha)</th>
                <th className="px-3 py-2">Err. rel. robuste (%)</th>
                <th className="px-3 py-2">R²</th>
                <th className="px-3 py-2">Couverture 90%</th>
                <th className="px-3 py-2">Temps train (s)</th>
                <th className="px-3 py-2">Latence (ms)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {Object.entries(report.model_comparison).map(([name, m]) => (
                <tr key={name} className={name === report.best_model ? "bg-emerald-50/70 font-semibold" : ""}>
                  <td className="px-3 py-2 font-mono">{name} {name === report.best_model ? "★" : ""}</td>
                  <td className="px-3 py-2">{m.mae_kg_ha}</td>
                  <td className="px-3 py-2">{m.rmse_kg_ha}</td>
                  <td className="px-3 py-2">{m.robust_rel_error_pct}%</td>
                  <td className="px-3 py-2">{m.r2}</td>
                  <td className="px-3 py-2">{m.interval_coverage != null ? `${(m.interval_coverage * 100).toFixed(1)}%` : "—"}</td>
                  <td className="px-3 py-2">{m.train_time_s}s</td>
                  <td className="px-3 py-2">{m.inference_latency_ms} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Horizon Comparison & Ablation Study side by side */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-olive-700">
            Comparaison par horizon anti-fuite (6m / 3m / 1m)
          </h3>
          <div className="space-y-2 text-xs">
            {Object.entries(report.horizon_comparison).map(([h, m]) => (
              <div key={h} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="font-medium">{h.replaceAll("_", " ")}</span>
                <span>
                  MAE <strong>{m.mae_kg_ha}</strong> kg/ha • R² <strong>{m.r2}</strong>
                </span>
              </div>
            ))}
          </div>

          {report.inter_region_test && Object.keys(report.inter_region_test).length > 0 && (
            <div className="mt-4 rounded-lg border border-emerald-700/20 bg-olive-50 p-3 text-xs">
              <div className="font-semibold text-olive-700">
                Test Inter-Région (région exclue : {String(report.inter_region_test.held_out_region)})
              </div>
              <div className="mt-1">
                MAE: <strong>{report.inter_region_test.mae_kg_ha} kg/ha</strong> • R²:{" "}
                <strong>{report.inter_region_test.r2}</strong> • Couverture:{" "}
                <strong>{(Number(report.inter_region_test.interval_coverage || 0) * 100).toFixed(1)}%</strong>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-olive-700">
            Étude d&apos;ablation (historique vs météo vs satellite vs drone)
          </h3>
          <div className="space-y-2 text-xs">
            {Object.entries(report.ablation_study).map(([stage, m]) => (
              <div key={stage} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="font-mono">{stage}</span>
                <span>
                  MAE <strong>{m.mae_kg_ha}</strong> kg/ha • R² <strong>{m.r2}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bias Analysis */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {(["by_region", "by_variety", "by_irrigation_mode"] as const).map((groupKey) => (
          <div key={groupKey} className="rounded-xl border border-emerald-900/10 bg-white p-4 shadow-sm">
            <h3 className="mb-2 text-xs font-semibold uppercase text-olive-700">
              Biais ({groupKey.replace("by_", "")})
            </h3>
            <div className="space-y-1.5 text-xs">
              {Object.entries(report.bias_analysis?.[groupKey] || {}).map(([label, stats]) => (
                <div key={label} className="flex items-center justify-between border-b pb-1">
                  <span>{label}</span>
                  <span className="font-mono">
                    MAE {stats.mae_kg_ha} | {stats.bias_pct > 0 ? "+" : ""}{stats.bias_pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
