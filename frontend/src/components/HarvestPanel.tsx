"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, PlusCircle, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Harvest, Parcel } from "@/lib/types";

interface HarvestPanelProps {
  token: string;
  roles: string[];
  parcels: Parcel[];
  harvests: Harvest[];
  onRefresh: () => void;
}

export default function HarvestPanel({ token, roles, parcels, harvests, onRefresh }: HarvestPanelProps) {
  const canValidate = roles.includes("AGRONOMIST") || roles.includes("ADMIN");

  const [parcelId, setParcelId] = useState(parcels[0]?.id || "");
  const [campaign, setCampaign] = useState(2026);
  const [harvestDate, setHarvestDate] = useState("2026-11-18");
  const [quantityKg, setQuantityKg] = useState("45000");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedParcel = parcels.find((p) => p.id === (parcelId || parcels[0]?.id));
  const previewYield =
    selectedParcel && Number(quantityKg) > 0
      ? (Number(quantityKg) / selectedParcel.areaHa).toFixed(1)
      : "—";

  async function handleDeclare(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const targetParcel = parcelId || parcels[0]?.id;
      const res = await apiFetch<Harvest>("/api/harvests", token, {
        method: "POST",
        body: JSON.stringify({
          parcelId: targetParcel,
          campaign: Number(campaign),
          harvestDate,
          quantityKg: Number(quantityKg),
        }),
      });
      setFeedback({
        type: "ok",
        text: `Récolte déclarée (${res.yieldKgHa} kg/ha) — en attente de validation agronomique.`,
      });
      onRefresh();
    } catch (err) {
      setFeedback({ type: "err", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleAction(id: string, action: "validate" | "reject") {
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch(`/api/harvests/${id}/${action}`, token, { method: "PUT" });
      setFeedback({
        type: "ok",
        text:
          action === "validate"
            ? "Récolte validée — événement harvest.validated publié sur RabbitMQ."
            : "Récolte rejetée.",
      });
      onRefresh();
    } catch (err) {
      setFeedback({ type: "err", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-olive-700">
          <PlusCircle className="h-5 w-5" />
          Processus P1 — Déclarer une récolte
        </h2>
        <form onSubmit={handleDeclare} className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">Parcelle</label>
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={parcelId || parcels[0]?.id || ""}
              onChange={(e) => setParcelId(e.target.value)}
            >
              {parcels.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.areaHa} ha — {p.region})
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
            <label className="mb-1 block text-xs font-medium text-slate-600">Date de récolte</label>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Quantité (kg) <span className="text-emerald-700">≈ {previewYield} kg/ha</span>
            </label>
            <input
              type="number"
              min="1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
            />
          </div>
          <div className="md:col-span-5 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Contrôle automatique de plausibilité : 100 – 25 000 kg/ha (BNF6).
            </span>
            <button
              disabled={busy || parcels.length === 0}
              className="rounded-lg bg-olive-700 px-4 py-2 text-sm font-medium text-white hover:bg-olive-800 disabled:opacity-50"
            >
              Déclarer la récolte
            </button>
          </div>
        </form>

        {feedback && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-lg p-3 text-sm ${
              feedback.type === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.type === "err" && <AlertTriangle className="h-4 w-4 shrink-0" />}
            {feedback.text}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-base font-semibold text-olive-700">
          Historique & File de validation ({harvests.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-olive-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-3 py-2">Campagne</th>
                <th className="px-3 py-2">Parcelle</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Quantité (kg)</th>
                <th className="px-3 py-2">Rendement (kg/ha)</th>
                <th className="px-3 py-2">Déclaré par</th>
                <th className="px-3 py-2">Statut</th>
                {canValidate && <th className="px-3 py-2">Validation</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {harvests.map((h) => {
                const pName = parcels.find((p) => p.id === h.parcelId)?.name || h.parcelId.slice(0, 8);
                return (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium">{h.campaign}</td>
                    <td className="px-3 py-2">{pName}</td>
                    <td className="px-3 py-2">{h.harvestDate}</td>
                    <td className="px-3 py-2">{h.quantityKg.toLocaleString()}</td>
                    <td className="px-3 py-2 font-semibold text-olive-700">{h.yieldKgHa.toFixed(1)}</td>
                    <td className="px-3 py-2 text-slate-500">{h.declaredBy}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          h.status === "VALIDATED"
                            ? "bg-emerald-100 text-emerald-800"
                            : h.status === "REJECTED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                    {canValidate && (
                      <td className="px-3 py-2">
                        {h.status === "DECLARED" ? (
                          <div className="flex gap-2">
                            <button
                              disabled={busy}
                              onClick={() => handleAction(h.id, "validate")}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-xs text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Valider
                            </button>
                            <button
                              disabled={busy}
                              onClick={() => handleAction(h.id, "reject")}
                              className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Rejeter
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {harvests.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-slate-400">
                    Aucune récolte enregistrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
