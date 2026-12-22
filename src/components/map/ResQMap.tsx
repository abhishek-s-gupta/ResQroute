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
  statusColor?: string;
}

export interface MapRoute {
  id: string;
  coordinates: [number, number][]; // [lat, lng]
  color?: string;
  dashed?: boolean;
}

function getBearingDeg(a: [number, number], b: [number, number]): number {
  const dLng = b[1] - a[1];
  const dLat = b[0] - a[0];
  // Screen-space angle in degrees (0 = East/Right, -90 = North/Up)
  return (Math.atan2(-dLat, dLng) * 180) / Math.PI;
}

export function ResQMap({
  center = [19.1197, 72.8464],
  zoom = 13,
  markers = [],
  routes = [],
  height = '420px',
  tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
}: {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  routes?: MapRoute[];
  height?: string;
  tileUrl?: string;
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

      L.tileLayer(tileUrl, {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const tilePane = map.getPane('tilePane');
      if (tilePane) {
        tilePane.style.filter = 'grayscale(20%) brightness(1.03) contrast(0.95)';
      }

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

      // 1. Draw routes + directional chevron arrows
      for (const r of routes) {
        if (r.coordinates.length < 2) continue;
        const color = r.color || '#2563EB';

        L.polyline(r.coordinates, {
          color,
          weight: r.dashed ? 3 : 4,
          opacity: r.dashed ? 0.65 : 0.9,
          dashArray: r.dashed ? '6 8' : undefined,
        }).addTo(group);

        // Add rotated directional chevron markers along the route
        const coords = r.coordinates;
        const step = Math.max(1, Math.floor(coords.length / 4));
        for (let i = 0; i < coords.length - 1; i += step) {
          const p1 = coords[i];
          const p2 = coords[Math.min(i + 1, coords.length - 1)];
          const midLat = (p1[0] + p2[0]) / 2;
          const midLng = (p1[1] + p2[1]) / 2;
          const angle = getBearingDeg(p1, p2);

          const arrowIcon = L.divIcon({
            className: '',
            iconSize: [20, 20],
            iconAnchor: [10, 10],
            html: `<div style="transform: rotate(${angle}deg); width:20px; height:20px; display:flex; align-items:center; justify-content:center;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${color}" stroke="#ffffff" stroke-width="2">
                <polygon points="5,3 20,12 5,21 9,12" />
              </svg>
            </div>`,
          });

          L.marker([midLat, midLng], { icon: arrowIcon, interactive: false }).addTo(group);
        }
      }

      // 2. Draw custom L.divIcon markers
      for (const m of markers) {
        let html = '';

        if (m.type === 'incident') {
          html = `
            <div style="position:relative; display:flex; flex-direction:column; align-items:center;">
              <div style="position:relative; width:34px; height:34px; display:flex; align-items:center; justify-content:center;">
                <span class="animate-ping" style="position:absolute; inset:0; border-radius:9999px; background:#DC2626; opacity:0.45;"></span>
                <div style="position:relative; width:30px; height:30px; border-radius:9999px; background:#DC2626; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center;">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                    <path d="M12 9v4"/><path d="M12 17h.01"/>
                  </svg>
                </div>
              </div>
              <div style="margin-top:2px; background:#DC2626; color:#ffffff; font-size:10px; font-weight:700; padding:1px 6px; border-radius:9999px; white-space:nowrap; box-shadow:0 1px 3px rgba(0,0,0,0.25);">
                ${m.title.split('(')[0].trim()}
              </div>
            </div>
          `;
        } else if (m.type === 'hospital') {
          const bg = m.statusColor || '#059669';
          html = `
            <div style="display:flex; flex-direction:column; align-items:center;">
              <div style="width:28px; height:28px; border-radius:8px; background:${bg}; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.25); display:flex; align-items:center; justify-content:center; color:#ffffff; font-weight:800; font-size:14px; font-family:sans-serif;">
                H
              </div>
              <div style="margin-top:2px; background:#ffffff; color:#0F172A; border:1px solid #CBD5E1; font-size:10px; font-weight:600; padding:1px 6px; border-radius:6px; white-space:nowrap; box-shadow:0 1px 3px rgba(0,0,0,0.15);">
                ${m.title.replace(' (Sim)', '')}
              </div>
            </div>
          `;
        } else {
          // Ambulance
          html = `
            <div style="display:flex; flex-direction:column; align-items:center;">
              <div style="position:relative; width:30px; height:30px; border-radius:9999px; background:#2563EB; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10 10H6"/><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
                  <path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14"/>
                  <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
                </svg>
              </div>
              <div style="margin-top:2px; background:#1E40AF; color:#ffffff; font-size:10px; font-weight:700; padding:1px 6px; border-radius:9999px; white-space:nowrap; box-shadow:0 1px 3px rgba(0,0,0,0.25);">
                ${m.title}
              </div>
            </div>
          `;
        }

        const icon = L.divIcon({
          className: '',
          html,
          iconSize: [120, 48],
          iconAnchor: [60, 16],
        });

        const marker = L.marker([m.lat, m.lng], { icon });
        marker.bindPopup(
          `<div style="font-family: sans-serif; min-width: 150px;">
            <div style="font-weight: 600; font-size: 13px; color: #0f172a;">${m.title}</div>
            ${m.subtitle ? `<div style="font-size: 11px; color: #475569; margin-top: 2px;">${m.subtitle}</div>` : ''}
          </div>`
        );
        marker.addTo(group);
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
