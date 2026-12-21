"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CalendarRange,
  FlaskConical,
  Leaf,
  LogOut,
  MapPin,
  Sparkles,
  Wheat,
  Check,
} from "lucide-react";
import { apiFetch, loginWithKeycloak } from "@/lib/api";
import type {
  AuthSession,
  CampaignPlan,
  ExperimentsReport,
  Farm,
  Forecast,
  Harvest,
  NotificationItem,
  Parcel,
} from "@/lib/types";
import HarvestPanel from "@/components/HarvestPanel";
import ForecastPanel from "@/components/ForecastPanel";
import PlanningPanel from "@/components/PlanningPanel";
import ExperimentsPanel from "@/components/ExperimentsPanel";

const ParcelMap = dynamic(() => import("@/components/ParcelMap"), { ssr: false });

type TabKey = "map" | "harvests" | "forecasts" | "planning" | "ml" | "notifications";

const DEMO_USERS = [
  { label: "Agriculteur (farmer1)", user: "farmer1", pass: "farmer123" },
  { label: "Agronome (agronomist1)", user: "agronomist1", pass: "agro123" },
  { label: "Data Scientist (datascientist1)", user: "datascientist1", pass: "ds123" },
  { label: "Admin (admin1)", user: "admin1", pass: "admin123" },
];

export default function HomePage() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [username, setUsername] = useState("agronomist1");
  const [password, setPassword] = useState("agro123");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<TabKey>("map");
  const [farms, setFarms] = useState<Farm[]>([]);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [selectedParcel, setSelectedParcel] = useState<Parcel | null>(null);
  const [harvests, setHarvests] = useState<Harvest[]>([]);
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [planCampaign, setPlanCampaign] = useState<number>(2026);
  const [campaignPlan, setCampaignPlan] = useState<CampaignPlan | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [mlReport, setMlReport] = useState<ExperimentsReport | null>(null);

  const loadPlan = useCallback(
    async (token: string, camp: number) => {
      try {
        const p = await apiFetch<CampaignPlan>(`/api/plans/${camp}`, token);
        setCampaignPlan(p);
      } catch {
        setCampaignPlan(null);
      }
    },
    []
  );

  const loadAllData = useCallback(
    async (sess: AuthSession, camp: number) => {
      const t = sess.accessToken;
      const [fRes, pRes, hRes, fcRes, nRes, mlRes] = await Promise.allSettled([
        apiFetch<Farm[]>("/api/farms", t),
        apiFetch<Parcel[]>("/api/parcels", t),
        apiFetch<Harvest[]>("/api/harvests", t),
        apiFetch<Forecast[]>("/api/yield-forecasts", t),
        apiFetch<NotificationItem[]>("/api/notifications", t),
        apiFetch<ExperimentsReport>("/api/ml/experiments/summary", t),
      ]);

      if (fRes.status === "fulfilled") setFarms(fRes.value);
      if (pRes.status === "fulfilled") {
        setParcels(pRes.value);
        setSelectedParcel((prev) => prev || pRes.value[0] || null);
      }
      if (hRes.status === "fulfilled") setHarvests(hRes.value);
      if (fcRes.status === "fulfilled") setForecasts(fcRes.value);
      if (nRes.status === "fulfilled") setNotifications(nRes.value);
      if (mlRes.status === "fulfilled") setMlReport(mlRes.value);
      await loadPlan(t, camp);
    },
    [loadPlan]
  );

  useEffect(() => {
    if (session) {
      loadAllData(session, planCampaign);
    }
  }, [session, loadAllData, planCampaign]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const s = await loginWithKeycloak(username, password);
      setSession(s);
    } catch (err) {
      setLoginError((err as Error).message);
    } finally {
      setLoggingIn(false);
    }
  }

  async function markNotificationRead(id: string) {
    if (!session) return;
    await apiFetch(`/api/notifications/${id}/read`, session.accessToken, { method: "PUT" });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "READ" } : n))
    );
  }

  const unreadCount = notifications.filter((n) => n.status === "UNREAD").length;

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-olive-800 via-olive-700 to-emerald-900 p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-olive-700 text-white">
              <Leaf className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-olive-800">OliveSmart [OLV-5]</h1>
              <p className="text-xs text-slate-500">
                Prévision du rendement des oliveraies • EMSI Marrakech
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Utilisateur Keycloak (Realm OliveSmart)
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Mot de passe</label>
              <input
                type="password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {loginError && (
              <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{loginError}</div>
            )}
            <button
              disabled={loggingIn}
              className="w-full rounded-lg bg-olive-700 py-2.5 text-sm font-semibold text-white hover:bg-olive-800 disabled:opacity-50"
            >
              {loggingIn ? "Connexion OIDC..." : "Se connecter via Keycloak"}
            </button>
          </form>

          <div className="mt-6 border-t pt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase text-slate-400">
              Comptes de démonstration
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.user}
                  type="button"
                  onClick={() => {
                    setUsername(u.user);
                    setPassword(u.pass);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-left text-xs hover:bg-olive-50"
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f5]">
      {/* Header */}
      <header className="border-b border-emerald-900/10 bg-olive-700 text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Leaf className="h-6 w-6 text-emerald-300" />
            <div>
              <div className="text-base font-bold leading-tight">OliveSmart — OLV-5</div>
              <div className="text-[11px] text-emerald-200">
                Prévision du rendement des oliveraies (PostGIS • RabbitMQ • SHAP • MLflow)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="text-right">
              <div className="font-semibold">{session.username}</div>
              <div className="text-emerald-200">{session.roles.join(", ")}</div>
            </div>
            <button
              onClick={() => setSession(null)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" /> Quitter
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6">
          {(
            [
              { key: "map", label: "Carte & Parcelles", icon: MapPin },
              { key: "harvests", label: "Récoltes (P1)", icon: Wheat },
              { key: "forecasts", label: "Prévisions & SHAP (P2)", icon: Sparkles },
              { key: "planning", label: "Planification (P3)", icon: CalendarRange },
              { key: "ml", label: "Expérimentations ML", icon: FlaskConical },
              { key: "notifications", label: `Alertes (${unreadCount})`, icon: Bell },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition ${
                tab === key
                  ? "border-olive-700 text-olive-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl p-6">
        {tab === "map" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-emerald-900/10 bg-white p-4 shadow-sm lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-olive-700">
                  Cartographie PostGIS des Parcelles Oléicoles ({parcels.length})
                </h2>
                <span className="text-xs text-slate-500">{farms.length} exploitations</span>
              </div>
              <ParcelMap
                parcels={parcels}
                selectedParcelId={selectedParcel?.id || null}
                onSelectParcel={setSelectedParcel}
              />
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-olive-700">Fiche Parcelle</h3>
                {selectedParcel ? (
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Nom</dt>
                      <dd className="font-semibold">{selectedParcel.name}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Exploitation</dt>
                      <dd>{selectedParcel.farmName}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Région</dt>
                      <dd>{selectedParcel.region}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Variété</dt>
                      <dd>{selectedParcel.variety}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Surface</dt>
                      <dd>{selectedParcel.areaHa} ha</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Âge verger</dt>
                      <dd>{selectedParcel.ageYears} ans</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Irrigation</dt>
                      <dd className="font-medium text-emerald-700">{selectedParcel.irrigationMode}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Inventaire arbres</dt>
                      <dd>
                        {selectedParcel.treeCount.toLocaleString()} ({selectedParcel.treeDensityPerHa}/ha)
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-xs text-slate-400">Cliquez sur une parcelle sur la carte.</p>
                )}
              </div>

              <div className="rounded-xl border border-emerald-900/10 bg-white p-4 shadow-sm">
                <h3 className="mb-2 text-xs font-semibold uppercase text-slate-500">Parcelles autorisées</h3>
                <div className="space-y-1.5">
                  {parcels.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedParcel(p)}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs ${
                        selectedParcel?.id === p.id
                          ? "bg-olive-700 text-white"
                          : "bg-slate-50 hover:bg-olive-50"
                      }`}
                    >
                      <div className="font-semibold">{p.name}</div>
                      <div className="opacity-80">
                        {p.region} • {p.areaHa} ha • {p.variety}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "harvests" && (
          <HarvestPanel
            token={session.accessToken}
            roles={session.roles}
            parcels={parcels}
            harvests={harvests}
            onRefresh={() => loadAllData(session, planCampaign)}
          />
        )}

        {tab === "forecasts" && (
          <ForecastPanel
            token={session.accessToken}
            roles={session.roles}
            parcels={parcels}
            forecasts={forecasts}
            onRefresh={() => loadAllData(session, planCampaign)}
          />
        )}

        {tab === "planning" && (
          <PlanningPanel
            token={session.accessToken}
            roles={session.roles}
            parcels={parcels}
            forecasts={forecasts}
            campaignPlan={campaignPlan}
            campaign={planCampaign}
            onChangeCampaign={setPlanCampaign}
            onRefresh={(c) => loadPlan(session.accessToken, c)}
          />
        )}

        {tab === "ml" && (
          <ExperimentsPanel
            token={session.accessToken}
            roles={session.roles}
            report={mlReport}
            onRefresh={() => loadAllData(session, planCampaign)}
          />
        )}

        {tab === "notifications" && (
          <div className="rounded-xl border border-emerald-900/10 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-olive-700">
              Centre d&apos;alertes ({notifications.length})
            </h2>
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 rounded-lg border p-4 text-sm ${
                    n.status === "UNREAD"
                      ? "border-amber-300 bg-amber-50/60"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div>
                    <span className="mr-2 rounded bg-olive-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {n.type}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(n.createdAt).toLocaleString("fr-FR")}
                    </span>
                    <p className="mt-1 text-slate-800">{n.message}</p>
                  </div>
                  {n.status === "UNREAD" && (
                    <button
                      onClick={() => markNotificationRead(n.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" /> Lu
                    </button>
                  )}
                </div>
              ))}
              {notifications.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-400">Aucune alerte reçue.</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
