export const MAP_INITIAL_CENTER = [36.2720, 50.0010]; // [lon, lat] Kharkiv overview
export const MAP_INITIAL_ZOOM = 11.0;
export const OPENFREEMAP_BRIGHT_URL = 'https://tiles.openfreemap.org/styles/bright';

export const METRO_LINE_COLORS = {
  'Холодногірсько-Заводська': '#c91d52',
  Салтівська: '#1877f2',
  Олексіївська: '#11965d',
};

export const OVERVIEW_PRIMARY_METROS = new Set([
  'Перемога',
  '23 Серпня',
  'Наукова',
  'Холодна Гора',
  'Київська',
  'Академіка Павлова',
  'Салтівська',
  'Захисників України',
  'Заводська',
  'Палац Спорту',
  'Ім. О.С. Масельського',
  'Індустріальна',
]);

export const METRO_OFFSETS = {
  'Історичний музей': { dotDx: 2, dotDy: -5, zoomDx: 0, zoomDy: -15 },
  'Майдан Конституції': { dotDx: -1, dotDy: 4, zoomDx: 0, zoomDy: 15 },
  Держпром: { dotDx: 0, dotDy: 0, zoomDx: -8, zoomDy: -13 },
  Університет: { dotDx: 0, dotDy: 0, zoomDx: 8, zoomDy: 13 },
  Спортивна: { dotDx: 0, dotDy: -2, zoomDx: 0, zoomDy: -14 },
  Метробудівників: { dotDx: 0, dotDy: 2, zoomDx: 0, zoomDy: 14 },
};

export function formatMetroDisplayLabel(name) {
  if (name === 'Ім. О.С. Масельського') return 'Імені О.С.<br>Масельського';
  if (name === 'Холодна Гора') return 'Холодна гора';
  if (name === 'Палац Спорту') return 'Палац спорту';
  if (name === '23 Серпня') return '23 серпня';
  return name;
}

const MAJOR_YELLOW_ROAD_IDS = new Set([
  'highway-motorway-link-casing',
  'highway-primary-casing',
  'highway-trunk-casing',
  'highway-motorway-casing',
  'highway-motorway-link',
  'highway-primary',
  'highway-trunk',
  'highway-motorway',
  'bridge-motorway-link-casing',
  'bridge-trunk-primary-casing',
  'bridge-motorway-casing',
  'bridge-motorway-link',
  'bridge-trunk-primary',
  'bridge-motorway',
  'road_oneway',
  'road_oneway_opposite',
]);

const BASE_SURFACE_LAYER_IDS = new Set([
  'background',
  'landcover-glacier',
  'landuse-residential',
  'landuse-suburb',
  'landuse-commercial',
  'landuse-industrial',
  'landuse-cemetery',
  'landuse-hospital',
  'landuse-school',
  'landuse-railway',
  'park',
  'landcover-wood',
  'landcover-grass',
  'landcover-grass-park',
  'waterway_tunnel',
  'waterway-other',
  'waterway-other-intermittent',
  'waterway-stream-canal',
  'waterway-stream-canal-intermittent',
  'waterway-river',
  'waterway-river-intermittent',
  'water',
  'water-intermittent',
  'landcover-ice-shelf',
  'landcover-sand',
  'building',
  'building-top',
]);

export async function buildRieltorMapStyle() {
  try {
    const res = await fetch(OPENFREEMAP_BRIGHT_URL);
    if (!res.ok) throw new Error('Style fetch failed');
    const style = await res.json();

    style.sources['esri-sat'] = {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: '&copy; Esri',
    };

    const baseLayers = [];
    const underMaskLayers = [];
    const majorRoadLayers = [];
    const labelLayers = [];
    let housenumberInserted = false;

    const ukNameExpr = ['coalesce', ['get', 'name:uk'], ['get', 'name_uk'], ['get', 'name']];

    for (const layer of style.layers) {
      const id = layer.id;
      layer.paint = layer.paint || {};
      layer.layout = layer.layout || {};

      if (id === 'background') {
        layer.paint['background-color'] = '#f2f4f8';
      }

      if (id === 'landuse-residential' || id === 'landuse-suburb') {
        layer.paint['fill-color'] = '#eceff5';
      } else if (
        id === 'landuse-industrial' ||
        id === 'landuse-commercial' ||
        id === 'landuse-railway'
      ) {
        layer.paint['fill-color'] = '#e1e5ef';
      } else if (id === 'landuse-hospital' || id === 'landuse-school') {
        layer.paint['fill-color'] = '#e9edf5';
      } else if (id === 'landuse-cemetery') {
        layer.paint['fill-color'] = '#dce8d6';
      } else if (id === 'park' || id === 'landcover-grass' || id === 'landcover-grass-park') {
        layer.paint['fill-color'] = '#bde39c';
        layer.paint['fill-opacity'] = 0.94;
      } else if (id === 'landcover-wood') {
        layer.paint['fill-color'] = '#afd98a';
        layer.paint['fill-opacity'] = 0.94;
      } else if (id === 'aeroway-area') {
        layer.paint['fill-color'] = '#d5dae8';
      }

      if (id === 'water' || id === 'water-intermittent') {
        layer.paint['fill-color'] = '#74c8f4';
      } else if (id.startsWith('waterway') && layer.type === 'line') {
        layer.paint['line-color'] = '#74c8f4';
      }

      if (id === 'building' || id === 'building-top') {
        layer.paint['fill-color'] = '#dfe4ed';
        if (id === 'building') layer.paint['fill-outline-color'] = '#cfd6e3';
      }

      if (
        id === 'highway-motorway' ||
        id === 'highway-trunk' ||
        id === 'highway-primary' ||
        id === 'bridge-motorway' ||
        id === 'bridge-trunk-primary'
      ) {
        layer.paint['line-color'] = '#f4c236';
        layer.paint['line-width'] = [
          'interpolate',
          ['exponential', 1.25],
          ['zoom'],
          9, 1.3,
          11.2, 2.7,
          13.5, 4.8,
          16, 10,
          19, 20,
        ];
      } else if (
        id === 'highway-motorway-casing' ||
        id === 'highway-trunk-casing' ||
        id === 'highway-primary-casing' ||
        id === 'bridge-motorway-casing' ||
        id === 'bridge-trunk-primary-casing'
      ) {
        layer.paint['line-color'] = '#d89d1e';
        layer.paint['line-width'] = [
          'interpolate',
          ['exponential', 1.25],
          ['zoom'],
          9, 2.1,
          11.2, 3.8,
          13.5, 6.4,
          16, 12.2,
          19, 23,
        ];
      } else if (
        id === 'highway-motorway-link' ||
        id === 'bridge-motorway-link' ||
        id === 'tunnel-motorway' ||
        id === 'tunnel-trunk-primary'
      ) {
        layer.paint['line-color'] = '#f4c236';
      } else if (id === 'highway-motorway-link-casing' || id === 'bridge-motorway-link-casing') {
        layer.paint['line-color'] = '#d89d1e';
      } else if (
        id === 'highway-secondary-tertiary' ||
        id === 'bridge-secondary-tertiary' ||
        id === 'highway-link' ||
        id === 'bridge-link'
      ) {
        layer.paint['line-color'] = '#ffffff';
        layer.paint['line-width'] = [
          'interpolate',
          ['exponential', 1.25],
          ['zoom'],
          9.5, 0.6,
          11.2, 1.3,
          13.5, 3.0,
          16, 7.5,
          19, 15,
        ];
      } else if (
        id === 'highway-secondary-tertiary-casing' ||
        id === 'bridge-secondary-tertiary-casing' ||
        id === 'highway-link-casing' ||
        id === 'bridge-link-casing'
      ) {
        layer.paint['line-color'] = '#cfd7e3';
        layer.paint['line-width'] = [
          'interpolate',
          ['exponential', 1.25],
          ['zoom'],
          9.5, 1.1,
          11.2, 2.1,
          13.5, 4.2,
          16, 9.2,
          19, 17.5,
        ];
      } else if (id === 'highway-minor' || id === 'bridge-minor') {
        layer.paint['line-color'] = '#ffffff';
      } else if (id === 'highway-minor-casing' || id === 'bridge-minor-casing') {
        layer.paint['line-color'] = '#d5dce6';
      } else if (id.startsWith('railway')) {
        layer.paint['line-color'] = '#cbd4e3';
      }

      if (
        id.startsWith('poi_') ||
        id.includes('shield') ||
        id === 'airport' ||
        id === 'boundary_3' ||
        id === 'boundary_disputed'
      ) {
        layer.layout['visibility'] = 'none';
      }

      if (
        id === 'highway-name-major' ||
        id === 'waterway_line_label' ||
        id === 'water_name_line_label' ||
        id === 'water_name_point_label'
      ) {
        layer.minzoom = 13.2;
      }

      if (id === 'label_other') {
        const hamletLayer = JSON.parse(JSON.stringify(layer));
        hamletLayer.id = 'label_hamlet';
        hamletLayer.minzoom = 10.2;
        hamletLayer.filter = ['in', ['get', 'class'], ['literal', ['hamlet', 'isolated_dwelling']]];
        hamletLayer.layout['text-field'] = ukNameExpr;
        hamletLayer.layout['text-font'] = ['Noto Sans Regular'];
        hamletLayer.layout['text-transform'] = 'none';
        hamletLayer.layout['text-letter-spacing'] = 0;
        hamletLayer.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 10, 11, 13, 12.5];
        hamletLayer.paint['text-color'] = '#3f4b73';
        hamletLayer.paint['text-halo-color'] = 'rgba(255, 255, 255, 0.78)';
        hamletLayer.paint['text-halo-width'] = 1.4;
        labelLayers.push(hamletLayer);

        layer.id = 'label_suburb';
        layer.minzoom = 13.3;
        layer.filter = [
          'all',
          [
            '!',
            [
              'in',
              ['get', 'class'],
              [
                'literal',
                [
                  'city',
                  'continent',
                  'country',
                  'state',
                  'town',
                  'village',
                  'hamlet',
                  'isolated_dwelling',
                ],
              ],
            ],
          ],
        ];
        layer.layout['text-field'] = ukNameExpr;
        layer.layout['text-font'] = ['Noto Sans Regular'];
        layer.layout['text-transform'] = 'none';
        layer.layout['text-letter-spacing'] = 0.02;
        layer.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 13.3, 11.5, 16, 13.5];
        layer.paint['text-color'] = '#4a5678';
        layer.paint['text-halo-color'] = 'rgba(255, 255, 255, 0.85)';
        layer.paint['text-halo-width'] = 1.5;
        labelLayers.push(layer);
        continue;
      }

      if (layer.type === 'symbol' && layer.layout['text-field']) {
        layer.layout['text-field'] = ukNameExpr;
        if (id === 'label_city' || id === 'label_city_capital') {
          layer.layout['text-font'] = ['Noto Sans Bold'];
          layer.layout['icon-image'] = '';
          layer.layout['text-size'] = ['interpolate', ['linear'], ['zoom'], 6, 13, 11, 20, 13, 22];
          layer.paint['text-color'] = '#364163';
          layer.paint['text-halo-color'] = 'rgba(255, 255, 255, 0.75)';
          layer.paint['text-halo-width'] = 1.6;
        } else if (id.startsWith('label_')) {
          layer.layout['icon-image'] = '';
          layer.paint['text-color'] = '#3f4b73';
          layer.paint['text-halo-color'] = 'rgba(255, 255, 255, 0.78)';
          layer.paint['text-halo-width'] = 1.4;
        } else if (id.startsWith('highway-name')) {
          layer.paint['text-color'] = '#475569';
          layer.paint['text-halo-color'] = 'rgba(255, 255, 255, 0.92)';
          layer.paint['text-halo-width'] = 1.6;
        }
      }

      if (!housenumberInserted && id === 'highway-name-path' && style.sources.openmaptiles) {
        labelLayers.push({
          id: 'building-housenumber',
          type: 'symbol',
          source: 'openmaptiles',
          'source-layer': 'housenumber',
          minzoom: 16,
          layout: {
            'text-field': ['get', 'housenumber'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 10.5,
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': '#64748b',
            'text-halo-color': 'rgba(255,255,255,0.9)',
            'text-halo-width': 1.3,
          },
        });
        housenumberInserted = true;
      }

      if (BASE_SURFACE_LAYER_IDS.has(id)) {
        baseLayers.push(layer);
      } else if (MAJOR_YELLOW_ROAD_IDS.has(id)) {
        majorRoadLayers.push(layer);
      } else if (layer.type === 'symbol') {
        labelLayers.push(layer);
      } else {
        underMaskLayers.push(layer);
      }
    }

    const satLayer = {
      id: 'esri-sat-layer',
      type: 'raster',
      source: 'esri-sat',
      layout: { visibility: 'none' },
      paint: { 'raster-opacity': 1 },
    };

    style.layers = [
      ...baseLayers,
      satLayer,
      ...underMaskLayers,
      ...majorRoadLayers,
      ...labelLayers,
    ];
    return style;
  } catch (err) {
    console.warn('Fallback to Carto Voyager raster style:', err);
    return {
      version: 8,
      sources: {
        voyager: {
          type: 'raster',
          tiles: ['https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png'],
          tileSize: 256,
          attribution: '&copy; OpenStreetMap &copy; CARTO',
        },
        'esri-sat': {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          ],
          tileSize: 256,
          attribution: '&copy; Esri',
        },
      },
      layers: [
        { id: 'voyager-base', type: 'raster', source: 'voyager' },
        { id: 'esri-sat-layer', type: 'raster', source: 'esri-sat', layout: { visibility: 'none' } },
      ],
    };
  }
}

function ringSignedArea(ring) {
  let area = 0;
  for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return area / 2;
}

export function buildInvertedSpotlightMask(geom) {
  const worldRing = [
    [-180, -85],
    [180, -85],
    [180, 85],
    [-180, 85],
    [-180, -85],
  ];
  const worldSign = Math.sign(ringSignedArea(worldRing)) || 1;
  const holeRings = [];

  const polys = geom.type === 'MultiPolygon' ? geom.coordinates : [geom.coordinates];
  for (const poly of polys) {
    if (!poly || !poly[0]) continue;
    const ext = poly[0].map((pt) => [pt[0], pt[1]]);
    const extSign = Math.sign(ringSignedArea(ext)) || 1;
    if (extSign === worldSign) ext.reverse();
    holeRings.push(ext);
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [worldRing, ...holeRings],
        },
      },
    ],
  };
}
