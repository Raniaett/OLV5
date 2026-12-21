"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Parcel } from "@/lib/types";

interface ParcelMapProps {
  parcels: Parcel[];
  selectedParcelId: string | null;
  onSelectParcel: (parcel: Parcel) => void;
}

export default function ParcelMap({ parcels, selectedParcelId, onSelectParcel }: ParcelMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [32.3, -6.8],
      zoom: 6,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors | OliveSmart OLV-5",
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    parcels.forEach((parcel) => {
      const isSelected = parcel.id === selectedParcelId;
      const color = isSelected ? "#d97706" : "#1b4332";

      if (parcel.geometry && parcel.geometry.coordinates?.[0]?.length) {
        const latLngs: L.LatLngExpression[] = parcel.geometry.coordinates[0].map(
          ([lon, lat]) => [lat, lon] as [number, number]
        );
        latLngs.forEach((pt) => bounds.push(pt));

        const polygon = L.polygon(latLngs, {
          color,
          fillColor: isSelected ? "#f59e0b" : "#2d6a4f",
          fillOpacity: isSelected ? 0.55 : 0.35,
          weight: isSelected ? 3 : 2,
        });

        polygon.bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;">
            <strong>${parcel.name}</strong><br/>
            <span>Exploitation: ${parcel.farmName} (${parcel.region})</span><br/>
            <span>Variété: ${parcel.variety} | ${parcel.irrigationMode}</span><br/>
            <span>Surface: ${parcel.areaHa} ha | Arbres: ${parcel.treeCount} (${parcel.treeDensityPerHa}/ha)</span>
          </div>`
        );
        polygon.on("click", () => onSelectParcel(parcel));
        polygon.addTo(group);
      } else {
        const pt: [number, number] = [parcel.centroidLat, parcel.centroidLon];
        bounds.push(pt);
        L.circleMarker(pt, {
          radius: 8,
          color,
          fillColor: "#2d6a4f",
          fillOpacity: 0.7,
        })
          .on("click", () => onSelectParcel(parcel))
          .addTo(group);
      }
    });

    if (bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 12 });
    }
  }, [parcels, selectedParcelId, onSelectParcel]);

  return <div ref={containerRef} className="h-[430px] w-full rounded-xl border border-emerald-900/10 shadow-inner" />;
}
