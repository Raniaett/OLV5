import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "OliveSmart [OLV-5] — Prévision du Rendement des Oliveraies",
  description: "Plateforme microservices Spring Boot & IA (SHAP, intervalles conformes, PostGIS) pour la prévision du rendement oléicole marocain.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
