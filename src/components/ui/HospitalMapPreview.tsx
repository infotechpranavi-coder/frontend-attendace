"use client";

import { useEffect, useRef, useState } from "react";
import type { Circle, Map as LeafletMap, Marker } from "leaflet";

interface HospitalMapPreviewProps {
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  onPickLocation?: (lat: number, lng: number) => void;
}

const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };

export function HospitalMapPreview({
  latitude,
  longitude,
  radiusMeters,
  onPickLocation,
}: HospitalMapPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const circleRef = useRef<Circle | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const onPickLocationRef = useRef<HospitalMapPreviewProps["onPickLocation"]>(onPickLocation);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    onPickLocationRef.current = onPickLocation;
  }, [onPickLocation]);

  function createPinIcon(L: typeof import("leaflet")) {
    return L.divIcon({
      className: "",
      iconSize: [36, 48],
      iconAnchor: [18, 48],
      popupAnchor: [0, -48],
      html: `
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="48" viewBox="0 0 36 48">
          <defs>
            <radialGradient id="pinGrad" cx="40%" cy="35%" r="60%">
              <stop offset="0%" stop-color="#ff6b4a"/>
              <stop offset="100%" stop-color="#c0392b"/>
            </radialGradient>
          </defs>
          <!-- Pin body -->
          <path d="M18 0 C8.06 0 0 8.06 0 18 C0 31.5 18 48 18 48 C18 48 36 31.5 36 18 C36 8.06 27.94 0 18 0 Z"
            fill="url(#pinGrad)" />
          <!-- Inner shadow arc for 3D effect -->
          <ellipse cx="18" cy="18" rx="10" ry="10" fill="rgba(0,0,0,0.15)" />
          <!-- White hole -->
          <ellipse cx="18" cy="18" rx="7" ry="7" fill="white" />
        </svg>
      `,
    });
  }

  // Initialize map once
  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      if (!containerRef.current || mapRef.current) return;

      const L = await import("leaflet");
      if (!isMounted || !containerRef.current) return;

      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        zoomControl: true,
        scrollWheelZoom: false,
      }).setView([INDIA_CENTER.lat, INDIA_CENTER.lng], 5);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      map.on("click", (event) => {
        const lat = Number(event.latlng.lat.toFixed(6));
        const lng = Number(event.latlng.lng.toFixed(6));
        onPickLocationRef.current?.(lat, lng);
      });

      mapRef.current = map;
      setMapReady(true);
    }

    initialize();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
      circleRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Update marker + circle + fit bounds whenever lat/lng/radius changes
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;

    if (!map || !L || !mapReady) return;

    // No location yet — reset to India overview
    if (latitude === null || longitude === null) {
      markerRef.current?.remove();
      markerRef.current = null;
      circleRef.current?.remove();
      circleRef.current = null;
      map.setView([INDIA_CENTER.lat, INDIA_CENTER.lng], 5);
      return;
    }

    const position: [number, number] = [latitude, longitude];
    const effectiveRadius = Math.max(radiusMeters || 100, 1);

    // --- Marker ---
    if (!markerRef.current) {
      markerRef.current = L.marker(position, {
        icon: createPinIcon(L),
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      markerRef.current.setLatLng(position);
    }

    // --- Circle ---
    if (!circleRef.current) {
      circleRef.current = L.circle(position, {
        radius: effectiveRadius,
        color: "#1d4ed8",
        fillColor: "#3b82f6",
        fillOpacity: 0.15,
        weight: 2,
        opacity: 0.9,
      }).addTo(map);
    } else {
      circleRef.current.setLatLng(position);
      circleRef.current.setRadius(effectiveRadius);
    }

    // --- Auto-fit so the FULL circle is always visible ---
    // We manually compute bounds by offsetting lat/lng by radius in degrees
    // This is more reliable than fitBounds on a leaflet circle for small radii
    const earthRadius = 6378137; // meters
    const deltaLat = (effectiveRadius / earthRadius) * (180 / Math.PI);
    const deltaLng =
      (effectiveRadius / (earthRadius * Math.cos((latitude * Math.PI) / 180))) *
      (180 / Math.PI);

    const bounds = L.latLngBounds(
      [latitude - deltaLat, longitude - deltaLng],
      [latitude + deltaLat, longitude + deltaLng]
    );

    map.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 16,
      animate: true,
    });
  }, [latitude, longitude, radiusMeters, mapReady]);

  return (
    <div
      ref={containerRef}
      className="h-72 w-full overflow-hidden rounded-xl border border-slate-300"
    />
  );
}
