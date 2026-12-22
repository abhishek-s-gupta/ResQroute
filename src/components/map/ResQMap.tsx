'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MapMarker {
  id: string;
  type: 'incident' | 'hospital' | 'ambulance';
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  statusColor?: string; // e.g., '#dc2626' | '#16a34a' | '#d97706' | '#64748b' | '#2563eb'
}

export interface MapRoute {
  id: string;
  coordinates: [number, number][]; // [lat, lng]
  color?: string;
  dashed?: boolean;
}

export function ResQMap({
  center = [19.1197, 72.8464], // Andheri, Mumbai
  zoom = 13,
  markers = [],
  routes = [],
  height = '420px',
}: {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  routes?: MapRoute[];
  height?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const layerGroupRef = useRef<import('leaflet').LayerGroup | null>(null);

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;

      if (!mounted || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
    }

    initMap();

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    async function updateLayers() {
      if (!mapRef.current || !layerGroupRef.current) return;
      const L = (await import('leaflet')).default;
      const group = layerGroupRef.current;
      group.clearLayers();

      // Draw routes
      for (const r of routes) {
        if (r.coordinates.length < 2) continue;
        L.polyline(r.coordinates, {
          color: r.color || '#2563eb',
          weight: r.dashed ? 3 : 5,
          opacity: r.dashed ? 0.65 : 0.9,
          dashArray: r.dashed ? '6 8' : undefined,
        }).addTo(group);
      }

      // Draw markers
      for (const m of markers) {
        const defaultColor =
          m.type === 'incident'
            ? '#dc2626'
            : m.type === 'hospital'
              ? '#16a34a'
              : '#2563eb';
        const color = m.statusColor || defaultColor;
        const radius = m.type === 'incident' ? 10 : 8;

        const circle = L.circleMarker([m.lat, m.lng], {
          radius,
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        });

        circle.bindPopup(
          `<div style="font-family: sans-serif; min-width: 150px;">
            <div style="font-weight: 600; font-size: 13px; color: #0f172a;">${m.title}</div>
            ${m.subtitle ? `<div style="font-size: 11px; color: #475569; margin-top: 2px;">${m.subtitle}</div>` : ''}
          </div>`
        );

        circle.addTo(group);
      }
    }

    updateLayers();
  }, [markers, routes]);

  return (
    <div
      ref={containerRef}
      style={{ height, width: '100%' }}
      className="rounded-lg border border-slate-200 overflow-hidden z-0 bg-slate-100"
    />
  );
}
