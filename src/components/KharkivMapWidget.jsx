import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  MAP_INITIAL_CENTER,
  MAP_INITIAL_ZOOM,
  buildRieltorMapStyle,
  buildInvertedSpotlightMask,
} from '../engine/mapStyle';

function createSinglePinElement() {
  const wrap = document.createElement('div');
  wrap.className = 'single-object-pin';
  wrap.innerHTML = `
    <svg width="36" height="44" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 1.5C8.00 1.5 1.5 8.00 1.5 16C1.5 26.25 16 38.5 16 38.5C16 38.5 30.5 26.25 30.5 16C30.5 8.00 24.00 1.5 16 1.5Z"
            fill="#1677ff" stroke="#ffffff" stroke-width="2.4"/>
      <circle cx="16" cy="15.5" r="5.5" fill="#ffffff"/>
    </svg>
  `;
  return wrap;
}

/**
 * Clean map widget:
 * - NO +/- buttons, NO UI switches, NO ЖК dots
 * - Shows ONLY:
 *   1) One single pin for the house
 *   2) Admin District contour + spotlight mask
 *   3) Residential Massif dashed boundary contour so agents clearly see exact borders!
 */
export default function KharkivMapWidget({
  engine,
  engineReady,
  markerPos,
  flyTarget,
  activeDistrict,
  activeMassif,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const layersReadyRef = useRef(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let mapInstance = null;
    let ro = null;

    (async () => {
      if (!containerRef.current) return;
      const style = await buildRieltorMapStyle();
      if (cancelled || !containerRef.current) return;

      mapInstance = new maplibregl.Map({
        container: containerRef.current,
        style,
        center: MAP_INITIAL_CENTER,
        zoom: MAP_INITIAL_ZOOM,
        maxZoom: 19,
        minZoom: 9.5,
        attributionControl: false,
        // На телефоне карта не перехватывает прокрутку страницы: двигать — двумя пальцами
        cooperativeGestures:
          typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
        locale: {
          'CooperativeGesturesHandler.TouchPanMessage': 'Двигайте карту двумя пальцами',
          'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + колесо мыши для масштаба',
          'CooperativeGesturesHandler.MacHelpText': '⌘ + колесо мыши для масштаба',
          'CooperativeGesturesHandler.MobileHelpText': 'Двигайте карту двумя пальцами',
        },
      });

      mapInstance.on('load', () => {
        if (!cancelled) setMapLoaded(true);
      });

      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          mapInstance?.resize();
        });
        ro.observe(containerRef.current);
      }

      mapRef.current = mapInstance;
    })();

    return () => {
      cancelled = true;
      ro?.disconnect();
      layersReadyRef.current = false;
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      if (mapInstance) {
        mapInstance.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Register District & Massif boundary layers once map + engine are ready
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !engineReady || layersReadyRef.current) return;
    layersReadyRef.current = true;

    map.addSource('district-mask-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    map.addSource('district-outline-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });
    map.addSource('massif-outline-src', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    const beforeMajorRoadLayerId = [
      'highway-motorway-link-casing',
      'highway-primary-casing',
      'highway-trunk-casing',
      'highway-motorway',
    ].find((id) => Boolean(map.getLayer(id)));

    const beforeLabelLayerId = [
      'waterway_line_label',
      'building-housenumber',
      'label_hamlet',
      'label_village',
      'label_city',
    ].find((id) => Boolean(map.getLayer(id)));

    // 1. Admin District Spotlight Mask + Solid Border
    map.addLayer(
      {
        id: 'district-mask-fill',
        type: 'fill',
        source: 'district-mask-src',
        paint: {
          'fill-color': '#6873f7',
          'fill-opacity': 0.28,
        },
      },
      beforeMajorRoadLayerId
    );

    map.addLayer(
      {
        id: 'district-outline-line',
        type: 'line',
        source: 'district-outline-src',
        paint: {
          'line-color': '#4f46e5',
          'line-width': 2.0,
          'line-opacity': 0.65,
        },
      },
      beforeLabelLayerId
    );

    // 2. Massif Tint + Crisp Dashed Boundary Contour
    map.addLayer(
      {
        id: 'massif-fill-layer',
        type: 'fill',
        source: 'massif-outline-src',
        paint: {
          'fill-color': '#7c3aed',
          'fill-opacity': 0.11,
        },
      },
      beforeMajorRoadLayerId
    );

    map.addLayer(
      {
        id: 'massif-outline-layer',
        type: 'line',
        source: 'massif-outline-src',
        paint: {
          'line-color': '#7c3aed',
          'line-width': 2.5,
          'line-dasharray': [3, 2],
          'line-opacity': 0.9,
        },
      },
      beforeLabelLayerId
    );
  }, [mapLoaded, engineReady]);

  // Sync Admin District Contour
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !engineReady || !layersReadyRef.current) return;
    const maskSrc = map.getSource('district-mask-src');
    const outSrc = map.getSource('district-outline-src');
    if (!maskSrc || !outSrc) return;

    const geom = activeDistrict && engine?.districtPolygons?.[activeDistrict];
    if (!geom) {
      maskSrc.setData({ type: 'FeatureCollection', features: [] });
      outSrc.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    maskSrc.setData(buildInvertedSpotlightMask(geom));
    outSrc.setData({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', geometry: geom, properties: { name: activeDistrict } }],
    });
  }, [activeDistrict, mapLoaded, engineReady, engine]);

  // Sync Massif Dashed Contour
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !engineReady || !layersReadyRef.current) return;
    const src = map.getSource('massif-outline-src');
    if (!src) return;

    if (!activeMassif) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const mObj = engine?.findMassifByName(activeMassif);
    if (!mObj || !Array.isArray(mObj.polygon) || mObj.polygon.length < 4) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    src.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [mObj.polygon] },
          properties: { name: mObj.name },
        },
      ],
    });
  }, [activeMassif, mapLoaded, engineReady, engine]);

  // Sync Single Object Pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    if (!markerPos || !markerPos.lat || !markerPos.lon) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const { lat, lon, zoom } = markerPos;
    if (markerRef.current) {
      markerRef.current.setLngLat([lon, lat]);
    } else {
      markerRef.current = new maplibregl.Marker({
        element: createSinglePinElement(),
        anchor: 'bottom',
        draggable: false,
      })
        .setLngLat([lon, lat])
        .addTo(map);
    }

    if (zoom) {
      map.flyTo({ center: [lon, lat], zoom, duration: 480 });
    }
  }, [markerPos, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !flyTarget?.center) return;
    map.flyTo({
      center: flyTarget.center,
      zoom: flyTarget.zoom || MAP_INITIAL_ZOOM,
      duration: 480,
    });
  }, [flyTarget, mapLoaded]);

  return (
    <div className="kh-clean-map-wrap">
      <div ref={containerRef} className="kh-clean-map-canvas" />
    </div>
  );
}
