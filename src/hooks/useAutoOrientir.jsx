import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Form, Tag } from 'antd';
import { ThunderboltFilled } from '@ant-design/icons';
import {
  autoOrientirEngine,
  getHaversineDistance,
  normHouseKey,
} from '../engine/autoOrientirEngine';
import { MAP_INITIAL_CENTER, MAP_INITIAL_ZOOM } from '../engine/mapStyle';

const LANDMARK_STRICT_RADIUS_M = 1500; // 1.5 km max radius for automatic landmark selection

export const UA_TO_OLX_DISTRICT = {
  'Індустріальний р-н': 'Индустриальный',
  'Київський р-н': 'Киевский',
  'Немишлянський р-н': 'Немышлянский',
  'Новобаварський р-н': 'Новобаварский',
  "Основ'янський р-н": 'Основянский',
  'Салтівський р-н': 'Салтовский',
  'Слобідський р-н': 'Слободской',
  'Холодногірський р-н': 'Холодногорский',
  'Шевченківський р-н': 'Шевченковский',
  Центр: 'Шевченковский',
  Передмістя: 'Пригород',
};

/**
 * Strict Auto-Orientir Hook:
 * - Agent enters ONLY `street` + `houseNumber`.
 * - ALL 6 derived fields (`adminDistrictOlx`, `rayon`, `metro`, `orientir`, `jk`, `jkClass`)
 *   are computed automatically and locked, while district & massif contours render on the map.
 */
export function useAutoOrientir(form) {
  const [engineReady, setEngineReady] = useState(false);

  const [streetQuery, setStreetQuery] = useState('');
  const [houseQuery, setHouseQuery] = useState('');
  const [selectedStreetObj, setSelectedStreetObj] = useState(null);

  const [markerPos, setMarkerPos] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [activeUaDistrict, setActiveUaDistrict] = useState('');
  const [activeMassifName, setActiveMassifName] = useState('');
  const [isFloorsLocked, setIsFloorsLocked] = useState(false);

  const houseTimerRef = useRef(null);
  const watchedHouse = Form.useWatch('houseNumber', form) || '';

  useEffect(() => {
    let mounted = true;
    autoOrientirEngine.init(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/data`).then(() => {
      if (mounted) setEngineReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const pickStrictLandmarks = useCallback((lat, lon, massifName = '') => {
    const massifLower = String(massifName || '').trim().toLowerCase();
    const pois = autoOrientirEngine.landmarksData
      .filter((l) => l.type !== 'area' && l.name.toLowerCase() !== massifLower)
      .map((l) => ({ ...l, dist: getHaversineDistance(lat, lon, l.lat, l.lon) }))
      .filter((l) => l.dist <= LANDMARK_STRICT_RADIUS_M)
      .sort((a, b) => a.dist - b.dist);

    const picked = [];
    const seenNames = new Set();
    const usedTypes = new Set();

    for (const p of pois) {
      if (picked.length >= 3) break;
      if (seenNames.has(p.name.toLowerCase())) continue;
      if (!usedTypes.has(p.type) || p.dist <= 200) {
        picked.push(p.name);
        seenNames.add(p.name.toLowerCase());
        usedTypes.add(p.type);
      }
    }

    return picked.length > 0 ? picked.join(', ') : 'Нет';
  }, []);

  const clearAutoFields = useCallback(() => {
    form.setFieldsValue({
      adminDistrictOlx: '',
      rayon: '',
      metro: 'Нет',
      orientir: 'Нет',
      jk: 'Нет',
      jkClass: 'Нет',
      totalFloors: '',
    });
    setIsFloorsLocked(false);
    setActiveUaDistrict('');
    setActiveMassifName('');
    setMarkerPos(null);
    setFlyTarget({
      center: MAP_INITIAL_CENTER,
      zoom: MAP_INITIAL_ZOOM,
      ts: Date.now(),
    });
  }, [form]);

  const applyResolution = useCallback(
    (res, { aptOverride } = {}) => {
      if (!res) return;

      if (res.street) {
        setSelectedStreetObj(res.street);
        setStreetQuery(res.street.shortDisplay);
      }

      const massifName = res.primaryMassif?.name || '';
      const olxDist = res.district
        ? UA_TO_OLX_DISTRICT[res.district] || res.district
        : '';
      const strictMetro =
        res.autoMetro && res.autoMetro !== 'Нет' ? res.autoMetro : 'Нет';
      const strictOrientir = pickStrictLandmarks(res.lat, res.lon, massifName);

      const patch = {
        adminDistrictOlx: olxDist,
        rayon: massifName,
        metro: strictMetro,
        orientir: strictOrientir,
        jk: res.jk ? res.jk.jk_name : 'Нет',
        jkClass: res.jk?.class ? res.jk.class : 'Нет',
      };

      if (res.jk) {
        patch.buildingType = 'Новострой';
      }

      // Строгая автоподстановка этажности из базы OSM:
      // если дом есть в базе — ставим точное значение и лочим поле;
      // если дома в базе нет — очищаем и разблокируем для ручного ввода.
      if (res.totalFloors) {
        patch.totalFloors = String(res.totalFloors);
        setIsFloorsLocked(true);
      } else {
        patch.totalFloors = '';
        setIsFloorsLocked(false);
      }

      if (res.street) {
        patch.street = res.street.shortDisplay;
      }
      if (res.house !== undefined) {
        patch.houseNumber = res.house;
        setHouseQuery(res.house);
      }
      if (aptOverride) {
        patch.apartmentNumber = aptOverride;
      }

      form.setFieldsValue(patch);
      if (res.totalFloors) {
        form.setFields([{ name: 'totalFloors', value: String(res.totalFloors), errors: [] }]);
      }

      setActiveUaDistrict(res.district || '');
      setActiveMassifName(massifName);
      setMarkerPos({
        lat: res.lat,
        lon: res.lon,
        zoom: 15.0, // Comfortable zoom showing BOTH the house pin AND the massif/district boundaries!
      });
    },
    [form, pickStrictLandmarks]
  );

  const resolveInitialAddress = useCallback(
    (streetText, houseText) => {
      if (!engineReady) return;
      const st = autoOrientirEngine.findStreetByText(streetText);
      if (!st) return;
      const res = autoOrientirEngine.resolveStreetAndHouse(st.street_id, houseText || '');
      if (res) applyResolution(res);
    },
    [engineReady, applyResolution]
  );

  // Street Autocomplete (without house counts)
  const streetOptions = useMemo(() => {
    if (!engineReady || !streetQuery || streetQuery.trim().length < 2) return [];
    const q = streetQuery.trim();
    const ranked = autoOrientirEngine.searchStreetsRanked(q, 10);
    const parsed = autoOrientirEngine.parseFullAddressString(q);

    const opts = [];
    if (parsed && (parsed.existsInRegistry || ranked.length === 0)) {
      const aptStr = parsed.apartment ? `, кв. ${parsed.apartment}` : '';
      opts.push({
        value: `__FAST__:${parsed.street.street_id}:${parsed.house}:${parsed.apartment || ''}`,
        isFast: true,
        parsed,
        label: (
          <div className="ao-opt-row ao-opt-fast">
            <div className="ao-opt-main">
              <div className="ao-opt-title" style={{ color: '#0958d9' }}>
                <ThunderboltFilled /> {parsed.street.shortDisplay}, {parsed.house}
                {aptStr}
              </div>
              <div className="ao-opt-sub">
                Заполнить адрес сразу
                {parsed.street.old_names?.length
                  ? ` • колиш. ${parsed.street.old_names.join(', ')}`
                  : ''}
              </div>
            </div>
            <Tag color="blue" style={{ margin: 0 }}>
              Полный адрес
            </Tag>
          </div>
        ),
      });
    }

    ranked.forEach(({ st }) => {
      const subParts = [];
      if (st.old_names?.length) subParts.push(`колиш. ${st.old_names.join(', ')}`);
      if (st.distNames?.length) {
        subParts.push(st.distNames.map((d) => d.replace(' р-н', '')).join(', '));
      }
      opts.push({
        value: st.shortDisplay,
        key: `st-${st.street_id}`,
        streetObj: st,
        label: (
          <div className="ao-opt-row">
            <div className="ao-opt-main">
              <div className="ao-opt-title">{st.shortDisplay}</div>
              {subParts.length ? <div className="ao-opt-sub">{subParts.join(' • ')}</div> : null}
            </div>
          </div>
        ),
      });
    });

    return opts;
  }, [engineReady, streetQuery]);

  const handleStreetSelect = (val, option) => {
    if (option?.isFast && option.parsed) {
      const { street, house, apartment } = option.parsed;
      const res = autoOrientirEngine.resolveStreetAndHouse(street.street_id, house);
      if (res) applyResolution(res, { aptOverride: apartment });
      return;
    }

    const st = option?.streetObj || autoOrientirEngine.findStreetByText(val);
    if (!st) return;

    const changed = !selectedStreetObj || selectedStreetObj.street_id !== st.street_id;
    setSelectedStreetObj(st);
    setStreetQuery(st.shortDisplay);
    form.setFieldsValue({
      street: st.shortDisplay,
      ...(changed ? { houseNumber: '' } : {}),
    });
    if (changed) {
      setHouseQuery('');
      clearAutoFields();
    }

    if (st.houseCount === 0 && st.map_bounds?.top_lat) {
      const res = autoOrientirEngine.resolveStreetAndHouse(st.street_id, '');
      if (res) applyResolution(res);
      return;
    }

    if (st.map_bounds?.top_lat && st.map_bounds?.bottom_lat) {
      setFlyTarget({
        center: [
          (st.map_bounds.top_lon + st.map_bounds.bottom_lon) / 2,
          (st.map_bounds.top_lat + st.map_bounds.bottom_lat) / 2,
        ],
        zoom: 15.0,
        ts: Date.now(),
      });
    }
  };

  const handleStreetChange = (val) => {
    setStreetQuery(val);
    form.setFieldsValue({ street: val });
    if (!val) {
      setSelectedStreetObj(null);
      setHouseQuery('');
      form.setFieldsValue({ houseNumber: '' });
      clearAutoFields();
    } else if (selectedStreetObj && val !== selectedStreetObj.shortDisplay) {
      setSelectedStreetObj(null);
    }
  };

  const houseOptions = useMemo(() => {
    if (!engineReady || !selectedStreetObj) return [];
    const list = autoOrientirEngine.getHouseSuggestions(
      selectedStreetObj.street_id,
      houseQuery,
      35
    );
    return list.map((item) => ({
      value: item.house,
      label: (
        <div className="ao-opt-row">
          <div className="ao-opt-main">
            <div className="ao-opt-title">{item.house}</div>
            {item.jk ? (
              <div className="ao-opt-sub" style={{ color: '#1677ff' }}>
                {item.jk.jk_name}
                {item.jk.class ? ` • ${item.jk.class}` : ''}
              </div>
            ) : null}
          </div>
        </div>
      ),
    }));
  }, [engineReady, selectedStreetObj, houseQuery]);

  const triggerHouseResolve = useCallback(
    (rawHouse) => {
      if (!engineReady) return;
      let st = selectedStreetObj;
      if (!st) {
        st = autoOrientirEngine.findStreetByText(form.getFieldValue('street'));
        if (st) setSelectedStreetObj(st);
      }
      if (!st || !String(rawHouse || '').trim()) return;
      const res = autoOrientirEngine.resolveStreetAndHouse(st.street_id, rawHouse);
      if (res) applyResolution(res);
    },
    [engineReady, selectedStreetObj, form, applyResolution]
  );

  const handleHouseSelect = (val) => {
    clearTimeout(houseTimerRef.current);
    setHouseQuery(val);
    form.setFieldsValue({ houseNumber: val });
    triggerHouseResolve(val);
  };

  const handleHouseChange = (val) => {
    setHouseQuery(val);
    form.setFieldsValue({ houseNumber: val });
    clearTimeout(houseTimerRef.current);
    if (!val || !val.trim()) {
      clearAutoFields();
      return;
    }
    if (engineReady && selectedStreetObj && val && val.trim()) {
        // Trigger house resolution after debounce regardless of presence in streetNormHouses.
        houseTimerRef.current = setTimeout(() => triggerHouseResolve(val), 320);
      }
  };

  return {
    engine: autoOrientirEngine,
    engineReady,
    selectedStreetObj,
    markerPos,
    flyTarget,
    activeUaDistrict,
    activeMassifName,
    isFloorsLocked,
    watchedHouse,
    streetOptions,
    houseOptions,
    handleStreetSelect,
    handleStreetChange,
    handleHouseSelect,
    handleHouseChange,
    triggerHouseResolve,
    resolveInitialAddress,
  };
}
