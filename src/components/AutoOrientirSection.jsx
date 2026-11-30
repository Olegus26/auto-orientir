import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Form,
  Row,
  Col,
  Select,
  AutoComplete,
  Input,
  Tag,
  Space,
  Typography,
  Button,
  Tooltip,
  message,
} from 'antd';
import {
  ThunderboltFilled,
  EyeOutlined,
  EyeInvisibleOutlined,
} from '@ant-design/icons';
import * as turf from '@turf/turf';
import { DISTRICTS, formatDist, formatMetroHint, normHouseKey } from '../engine/autoOrientirEngine';
import { METRO_LINE_COLORS, MAP_INITIAL_CENTER, MAP_INITIAL_ZOOM } from '../engine/mapStyle';
import KharkivMapWidget from './KharkivMapWidget';

const { Text } = Typography;

/**
 * Clean Rieltor-grade Ant Design Auto-Orientir Location Section.
 * Works inside any Ant Design `<Form form={form} layout="vertical">`.
 */
export default function AutoOrientirSection({
  form,
  engine,
  engineReady,
  onJKDetected,
  externalResolveTrigger,
}) {
  const [streetQuery, setStreetQuery] = useState('');
  const [houseQuery, setHouseQuery] = useState('');
  const [jkQuery, setJkQuery] = useState('');
  const [massifQuery, setMassifQuery] = useState('');

  const [selectedStreetObj, setSelectedStreetObj] = useState(null);
  const [selectedJKObj, setSelectedJKObj] = useState(null);

  const [showMap, setShowMap] = useState(true);
  const [markerPos, setMarkerPos] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [mapStatus, setMapStatus] = useState('');
  const [postCode, setPostCode] = useState(0);

  const [nearbyMassifs, setNearbyMassifs] = useState([]);
  const [massifHint, setMassifHint] = useState('');
  const [metroHint, setMetroHint] = useState('');
  const [metroChips, setMetroChips] = useState([]);
  const [landmarkChips, setLandmarkChips] = useState([]);

  const houseDebounceRef = useRef(null);

  const watchedDistrict = Form.useWatch('adminDistrict', form) || '';
  const watchedMassif = Form.useWatch('massif', form) || '';
  const watchedMetro = Form.useWatch('metro', form) || '';
  const watchedLandmarks = Form.useWatch('landmarks', form) || [];
  const watchedHouse = Form.useWatch('houseNumber', form) || '';
  const watchedJkClass = Form.useWatch('jkClass', form) || '';

  const applyResolution = useCallback(
    (res, options = {}) => {
      if (!res) return;
      const { preserveManualJK = false, aptOverride } = options;

      if (res.street) {
        setSelectedStreetObj(res.street);
        setStreetQuery(res.street.shortDisplay);
      }

      const patch = {
        lat: res.lat,
        lon: res.lon,
        postCode: res.postCode || 0,
      };

      if (res.street) {
        patch.street = res.street.shortDisplay;
        patch.streetId = res.street.street_id;
      }
      if (res.house !== undefined) {
        patch.houseNumber = res.house;
        setHouseQuery(res.house);
      }
      if (aptOverride) {
        patch.apartment = aptOverride;
      }
      if (res.district) {
        patch.adminDistrict = res.district;
      }

      if (res.primaryMassif) {
        patch.massif = res.primaryMassif.name;
        setMassifQuery(res.primaryMassif.name);
        const gShort = (res.primaryMassif.group || '').replace(' р-н', '');
        const distPart = res.primaryMassif.inside
          ? ' • в границах массива'
          : res.primaryMassif.dist !== undefined
            ? ` • ~${formatDist(res.primaryMassif.dist)}`
            : '';
        setMassifHint(gShort ? `Район «${gShort}»${distPart}` : '');
      }
      setNearbyMassifs(res.topMassifs || []);

      const effectiveJK = preserveManualJK ? selectedJKObj : res.jk;
      if (effectiveJK) {
        setSelectedJKObj(effectiveJK);
        patch.complex = effectiveJK.jk_name;
        patch.jkClass = effectiveJK.class || '';
        onJKDetected?.(effectiveJK);
      } else if (!preserveManualJK) {
        setSelectedJKObj(null);
        patch.complex = undefined;
        patch.jkClass = '';
      }

      patch.metro = res.autoMetro || 'Нет';
      setMetroHint(res.metroHint || '');
      setMetroChips(res.metroChips || []);

      patch.landmarks = res.autoLandmarks || [];
      setLandmarkChips(res.landmarkChips || []);

      form.setFieldsValue(patch);

      setPostCode(res.postCode || 0);
      setMarkerPos({
        lat: res.lat,
        lon: res.lon,
        zoom: res.isApproximate ? 15.2 : 16.5,
      });

      if (res.street) {
        setMapStatus(
          res.isApproximate
            ? `Дом «${res.house || '—'}» вне реестра — центр ${res.street.shortDisplay}`
            : `📍 ${res.street.shortDisplay}, ${res.house}${
                effectiveJK ? ` • ${effectiveJK.jk_name}` : ''
              }`
        );
      } else {
        setMapStatus(`📍 Точка на карте (${res.district || 'Харьков'})`);
      }
    },
    [form, onJKDetected, selectedJKObj]
  );

  useEffect(() => {
    if (!engineReady || !externalResolveTrigger) return;
    const { streetName, houseNumber, jkName, clear } = externalResolveTrigger;

    if (clear) {
      setSelectedStreetObj(null);
      setSelectedJKObj(null);
      setStreetQuery('');
      setHouseQuery('');
      setJkQuery('');
      setMassifQuery('');
      setNearbyMassifs([]);
      setMassifHint('');
      setMetroHint('');
      setMetroChips([]);
      setLandmarkChips([]);
      setPostCode(0);
      setMarkerPos(null);
      setMapStatus('');
      setFlyTarget({
        type: 'center',
        center: MAP_INITIAL_CENTER,
        zoom: MAP_INITIAL_ZOOM,
        ts: Date.now(),
      });
      return;
    }

    if (jkName && engine.jkByName.has(jkName)) {
      const jk = engine.jkByName.get(jkName);
      setSelectedJKObj(jk);
      if (Array.isArray(jk.houses) && jk.houses.length > 0) {
        const [stId, hLabel] = jk.houses[0];
        const res = engine.resolveStreetAndHouse(stId, hLabel);
        if (res) {
          res.jk = jk;
          applyResolution(res);
          return;
        }
      }
    }

    if (streetName) {
      const st = engine.findStreetByText(streetName);
      if (st) {
        const res = engine.resolveStreetAndHouse(st.street_id, houseNumber || '');
        if (res) applyResolution(res);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineReady, externalResolveTrigger]);

  // 1. JK Options & Handlers
  const jkOptions = useMemo(() => {
    if (!engineReady) return [];
    const list = engine.searchJKsRanked(jkQuery, watchedDistrict, 40);
    return list.map((jk) => {
      const firstAddr = jk.address ? jk.address.split(';')[0] : '';
      const sub = [jk.district?.replace(' р-н', ''), firstAddr].filter(Boolean).join(' • ');
      return {
        value: jk.jk_name,
        jk,
        label: (
          <div className="ao-opt-row">
            <div className="ao-opt-main">
              <div className="ao-opt-title">{jk.jk_name}</div>
              {sub ? <div className="ao-opt-sub">{sub}</div> : null}
            </div>
            {jk.class ? (
              <Tag color="purple" bordered={false} style={{ margin: 0 }}>
                {jk.class}
              </Tag>
            ) : null}
          </div>
        ),
      };
    });
  }, [engineReady, engine, jkQuery, watchedDistrict]);

  const handleJKSelect = (val, option) => {
    const jk = option?.jk || engine.jkByName.get(val);
    if (!jk) return;
    setSelectedJKObj(jk);
    setJkQuery('');
    form.setFieldsValue({
      complex: jk.jk_name,
      jkClass: jk.class || '',
    });
    onJKDetected?.(jk);

    if (Array.isArray(jk.houses) && jk.houses.length > 0) {
      const [firstStId, firstHouse] = jk.houses[0];
      const res = engine.resolveStreetAndHouse(firstStId, firstHouse);
      if (res) {
        res.jk = jk;
        applyResolution(res);
        return;
      }
    }

    if (jk.lat && jk.lon) {
      const dist = jk.district || engine.detectDistrictPolygon(jk.lat, jk.lon) || '';
      const spatial = engine.computeSpatialContext(jk.lat, jk.lon, dist);
      applyResolution(
        {
          street: null,
          house: '',
          lat: jk.lat,
          lon: jk.lon,
          postCode: 0,
          isApproximate: false,
          district: dist,
          jk,
          ...spatial,
        },
        { preserveManualJK: true }
      );
      setMapStatus(`🏢 ${jk.jk_name}${jk.address ? ` (${jk.address})` : ''}`);
    }
  };

  const handleJKClear = () => {
    setSelectedJKObj(null);
    setJkQuery('');
    form.setFieldsValue({ complex: undefined, jkClass: '' });
  };

  const handlePickJKSectionHouse = (stId, hLabel) => {
    if (!engineReady) return;
    const res = engine.resolveStreetAndHouse(stId, hLabel);
    if (res) {
      if (selectedJKObj) res.jk = selectedJKObj;
      applyResolution(res, { preserveManualJK: Boolean(selectedJKObj) });
    }
  };

  // 2. Street Autocomplete
  const streetOptions = useMemo(() => {
    if (!engineReady || !streetQuery || streetQuery.trim().length < 2) return [];
    const q = streetQuery.trim();
    const ranked = engine.searchStreetsRanked(q, 12);
    const parsed = engine.parseFullAddressString(q);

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
              <div className="ao-opt-title" style={{ color: '#6d28d9' }}>
                <ThunderboltFilled /> {parsed.street.shortDisplay}, д. {parsed.house}
                {aptStr}
              </div>
              <div className="ao-opt-sub">
                Заполнить весь адрес сразу
                {parsed.street.old_names?.length
                  ? ` • колиш. ${parsed.street.old_names.join(', ')}`
                  : ''}
              </div>
            </div>
            <Tag color="purple" bordered={false} style={{ margin: 0 }}>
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
        subParts.push(st.distNames.map((d) => d.replace(' р-н', '')).join(', ') + ' р-н');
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
            <Tag bordered={false} style={{ margin: 0 }}>
              {st.houseCount} д.
            </Tag>
          </div>
        ),
      });
    });

    return opts;
  }, [engineReady, engine, streetQuery]);

  const handleStreetSelect = (val, option) => {
    if (option?.isFast && option.parsed) {
      const { street, house, apartment } = option.parsed;
      const res = engine.resolveStreetAndHouse(street.street_id, house);
      if (res) applyResolution(res, { aptOverride: apartment });
      return;
    }

    const st = option?.streetObj || engine.findStreetByText(val);
    if (!st) return;

    const changed = !selectedStreetObj || selectedStreetObj.street_id !== st.street_id;
    setSelectedStreetObj(st);
    setStreetQuery(st.shortDisplay);
    form.setFieldsValue({
      street: st.shortDisplay,
      streetId: st.street_id,
      ...(changed ? { houseNumber: '' } : {}),
    });
    if (changed) setHouseQuery('');

    if (st.houseCount === 0 && st.map_bounds?.top_lat) {
      const res = engine.resolveStreetAndHouse(st.street_id, '');
      if (res) applyResolution(res);
      return;
    }

    if (st.map_bounds?.top_lat && st.map_bounds?.bottom_lat) {
      setFlyTarget({
        type: 'center',
        center: [
          (st.map_bounds.top_lon + st.map_bounds.bottom_lon) / 2,
          (st.map_bounds.top_lat + st.map_bounds.bottom_lat) / 2,
        ],
        zoom: 15.2,
        ts: Date.now(),
      });
    }
  };

  const handleStreetChange = (val) => {
    setStreetQuery(val);
    form.setFieldsValue({ street: val });
    if (!val) {
      setSelectedStreetObj(null);
      form.setFieldsValue({ streetId: undefined, houseNumber: '' });
      setHouseQuery('');
    } else if (selectedStreetObj && val !== selectedStreetObj.shortDisplay) {
      setSelectedStreetObj(null);
    }
  };

  // 3. House Number Autocomplete
  const houseOptions = useMemo(() => {
    if (!engineReady || !selectedStreetObj) return [];
    const list = engine.getHouseSuggestions(selectedStreetObj.street_id, houseQuery, 35);
    return list.map((item) => ({
      value: item.house,
      houseItem: item,
      label: (
        <div className="ao-opt-row">
          <div className="ao-opt-main">
            <div className="ao-opt-title">{item.house}</div>
            {item.jk ? (
              <div className="ao-opt-sub" style={{ color: '#7c3aed' }}>
                {item.jk.jk_name}
              </div>
            ) : null}
          </div>
          {item.district ? (
            <Tag bordered={false} style={{ margin: 0 }}>
              {item.district.replace(' р-н', '')}
            </Tag>
          ) : null}
        </div>
      ),
    }));
  }, [engineReady, engine, selectedStreetObj, houseQuery]);

  const triggerHouseResolve = useCallback(
    (rawHouse, stOverride = null) => {
      if (!engineReady) return;
      let st = stOverride || selectedStreetObj;
      if (!st) {
        const rawSt = form.getFieldValue('street');
        st = engine.findStreetByText(rawSt);
        if (st) setSelectedStreetObj(st);
      }
      if (!st || !String(rawHouse || '').trim()) return;
      const res = engine.resolveStreetAndHouse(st.street_id, rawHouse);
      if (res) applyResolution(res);
    },
    [engineReady, selectedStreetObj, form, engine, applyResolution]
  );

  const handleHouseSelect = (val) => {
    clearTimeout(houseDebounceRef.current);
    setHouseQuery(val);
    form.setFieldsValue({ houseNumber: val });
    triggerHouseResolve(val);
  };

  const handleHouseChange = (val) => {
    setHouseQuery(val);
    form.setFieldsValue({ houseNumber: val });
    clearTimeout(houseDebounceRef.current);

    if (engineReady && selectedStreetObj && val && val.trim().length > 0) {
      const nMap = engine.streetNormHouses.get(selectedStreetObj.street_id);
      if (nMap && nMap.has(normHouseKey(val))) {
        houseDebounceRef.current = setTimeout(() => {
          triggerHouseResolve(val);
        }, 340);
      }
    }
  };

  // 4. District, Massif, Metro & Landmark Handlers
  const handleDistrictChange = (dist) => {
    form.setFieldsValue({ adminDistrict: dist });
    if (dist && engineReady && engine.districtPolygons?.[dist]) {
      setFlyTarget({
        type: 'bounds',
        geom: engine.districtPolygons[dist],
        maxZoom: 13.6,
        ts: Date.now(),
      });
    } else if (!dist) {
      setFlyTarget({
        type: 'center',
        center: MAP_INITIAL_CENTER,
        zoom: MAP_INITIAL_ZOOM,
        ts: Date.now(),
      });
    }
  };

  const massifOptions = useMemo(() => {
    if (!engineReady) return [];
    const matches = engine.searchMassifsRanked(massifQuery, watchedDistrict, 60);
    return matches.map((m) => {
      const groupShort = (m.group || '').replace(' р-н', '');
      const aliasSub =
        (m.aliases || []).find((a) => !m.name.toLowerCase().includes(a.toLowerCase())) || '';
      return {
        value: m.name,
        massifObj: m,
        label: (
          <div className="ao-opt-row">
            <div className="ao-opt-main">
              <div className="ao-opt-title">{m.name}</div>
              {aliasSub ? <div className="ao-opt-sub">{aliasSub}</div> : null}
            </div>
            {groupShort ? (
              <Tag bordered={false} style={{ margin: 0 }}>
                {groupShort}
              </Tag>
            ) : null}
          </div>
        ),
      };
    });
  }, [engineReady, engine, massifQuery, watchedDistrict]);

  const handleMassifSelect = (val, option) => {
    const mObj = option?.massifObj || engine.findMassifByName(val);
    setMassifQuery(val);
    form.setFieldsValue({ massif: val });
    if (!mObj) return;

    const gShort = (mObj.group || '').replace(' р-н', '');
    setMassifHint(gShort ? `Район «${gShort}»` : '');

    const hasSpecificHouse = Boolean(selectedStreetObj && watchedHouse);
    const curDist = form.getFieldValue('adminDistrict');
    const compatible =
      curDist && (mObj.group === curDist || (mObj.districts || []).includes(curDist));
    if (!curDist || (!hasSpecificHouse && !compatible)) {
      const targetDist =
        mObj.group && mObj.group !== 'Центр' ? mObj.group : mObj.districts?.[0] || 'Центр';
      form.setFieldsValue({ adminDistrict: targetDist });
    }

    if (!hasSpecificHouse && mObj.polygon?.length >= 4) {
      setFlyTarget({
        type: 'bounds',
        geom: turf.polygon([mObj.polygon]),
        maxZoom: 15.0,
        ts: Date.now(),
      });
      if (mObj.lat && mObj.lon) {
        const spatial = engine.computeSpatialContext(
          mObj.lat,
          mObj.lon,
          form.getFieldValue('adminDistrict') || mObj.group,
          mObj.name
        );
        setMetroChips(spatial.metroChips);
        setLandmarkChips(spatial.landmarkChips);
        form.setFieldsValue({
          metro: spatial.autoMetro,
          landmarks: spatial.autoLandmarks,
        });
        setMetroHint(spatial.metroHint);
      }
    }
  };

  const metroSelectOptions = useMemo(() => {
    const base = [{ value: 'Нет', label: 'Нет (метро далеко)' }];
    if (!engineReady) return base;
    engine.metroData.forEach((m) => {
      const color = METRO_LINE_COLORS[m.line] || '#1877f2';
      base.push({
        value: m.name,
        searchText: `${m.name} ${m.old_name || ''} ${m.line || ''}`.toLowerCase(),
        label: (
          <Space size={8}>
            <span
              style={{
                display: 'inline-block',
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: color,
              }}
            />
            <span>{m.name}</span>
            {m.old_name ? (
              <Text type="secondary" style={{ fontSize: 12 }}>
                (колиш. {m.old_name})
              </Text>
            ) : null}
          </Space>
        ),
      });
    });
    return base;
  }, [engineReady, engine]);

  const landmarkSelectOptions = useMemo(() => {
    const seen = new Set();
    const out = [];
    landmarkChips.forEach((item) => {
      seen.add(item.name);
      out.push({
        value: item.name,
        label: `${item.name} (${formatDist(item.dist)})`,
      });
    });
    if (engineReady) {
      engine.landmarksData.slice(0, 120).forEach((l) => {
        if (!seen.has(l.name)) {
          seen.add(l.name);
          out.push({ value: l.name, label: l.name });
        }
      });
    }
    return out;
  }, [engineReady, engine, landmarkChips]);

  const toggleLandmarkTag = (name) => {
    const current = Array.isArray(watchedLandmarks) ? [...watchedLandmarks] : [];
    const idx = current.findIndex((x) => x.toLowerCase() === name.toLowerCase());
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(name);
    }
    form.setFieldsValue({ landmarks: current });
  };

  const handleMapPickPoint = useCallback(
    (lat, lon, sourceLabel) => {
      if (!engineReady) return;
      const res = engine.reverseGeocode(lat, lon);
      if (res) {
        applyResolution(res);
        if (!res.street) {
          setMapStatus(`${sourceLabel}: вне зданий реестра (${res.district})`);
        }
      }
    },
    [engineReady, engine, applyResolution]
  );

  const handleMapPickHouseDot = useCallback(
    (stId, hLabel) => {
      if (!engineReady) return;
      const res = engine.resolveStreetAndHouse(stId, hLabel);
      if (res) applyResolution(res);
    },
    [engineReady, engine, applyResolution]
  );

  const handleMapPickJKDot = useCallback(
    (jk) => {
      handleJKSelect(jk.jk_name, { jk });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engineReady, engine]
  );

  const handleMapPickMetro = useCallback(
    (station) => {
      form.setFieldsValue({ metro: station.name });
      setMetroHint(
        `🚇 ${station.line} линия${station.old_name ? ` • колиш. ${station.old_name}` : ''}`
      );
      message.info(`Метро: ${station.name}`);
    },
    [form]
  );

  const multiStreetJK =
    selectedJKObj?.houses?.length > 1 &&
    new Set(selectedJKObj.houses.map((x) => x[0])).size > 1;

  return (
    <div className="ao-clean-section">
      {/* Hidden technical fields */}
      <Form.Item name="streetId" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="jkClass" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="lat" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="lon" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="postCode" hidden>
        <Input />
      </Form.Item>

      {/* 1. Город + Новострой (ЖК) */}
      <Row gutter={14}>
        <Col xs={24} sm={8}>
          <Form.Item
            label="Город *"
            name="city"
            rules={[{ required: true, message: 'Выберите город' }]}
          >
            <Select
              size="large"
              options={[
                { value: 'г. Харьков', label: 'г. Харьков' },
                { value: 'Харьковская обл. (Пригород)', label: 'Пригород Харькова' },
              ]}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={16}>
          <Form.Item
            label={
              <Space size={8}>
                <span>Новострой (ЖК)</span>
                {watchedJkClass ? (
                  <Tag color="purple" bordered={false} style={{ margin: 0 }}>
                    {watchedJkClass}
                  </Tag>
                ) : null}
              </Space>
            }
            name="complex"
          >
            <Select
              size="large"
              showSearch
              allowClear
              placeholder="Новобудова / ЖК (напр. Олімп, Пташка, ЖС-1...)"
              filterOption={false}
              onSearch={setJkQuery}
              onSelect={handleJKSelect}
              onClear={handleJKClear}
              options={jkOptions}
              optionLabelProp="value"
              notFoundContent={engineReady ? 'ЖК не найден' : 'Загрузка базы ЖК...'}
            />
          </Form.Item>
        </Col>
      </Row>

      {/* Multi-section JK pills */}
      {selectedJKObj && Array.isArray(selectedJKObj.houses) && selectedJKObj.houses.length > 1 ? (
        <div className="ao-jk-houses-bar">
          <Text strong style={{ fontSize: 13, color: '#5b21b6' }}>
            Секции / дома {selectedJKObj.jk_name}:
          </Text>
          <div className="r-pills-wrap">
            {selectedJKObj.houses.map(([stId, hLabel]) => {
              const stObj = engine.streetById.get(stId);
              const isActive =
                selectedStreetObj?.street_id === stId &&
                String(watchedHouse).trim() === String(hLabel).trim();
              const text = multiStreetJK && stObj ? `${stObj.shortDisplay}, ${hLabel}` : hLabel;
              return (
                <button
                  key={`${stId}-${hLabel}`}
                  type="button"
                  className={`r-pill-btn ${isActive ? 'is-active' : ''}`}
                  style={{ minHeight: 34, padding: '0 12px', fontSize: 13 }}
                  onClick={() => handlePickJKSectionHouse(stId, hLabel)}
                >
                  {text}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* 2. Улица + Номер дома + Квартира */}
      <Row gutter={14}>
        <Col xs={24} sm={14}>
          <Form.Item
            label={
              <Space size={8} wrap>
                <span>Улица *</span>
                {selectedStreetObj?.old_names?.length ? (
                  <Tooltip title={`Старые названия: ${selectedStreetObj.old_names.join(', ')}`}>
                    <Tag color="gold" bordered={false} style={{ margin: 0, fontSize: 11.5 }}>
                      колиш. {selectedStreetObj.old_names[0]}
                    </Tag>
                  </Tooltip>
                ) : null}
              </Space>
            }
            name="street"
            rules={[{ required: true, message: 'Укажите улицу' }]}
          >
            <AutoComplete
              size="large"
              options={streetOptions}
              onSelect={handleStreetSelect}
              onChange={handleStreetChange}
              placeholder="Улица или полный адрес (напр. Сумская 59, Гагарина 211)"
              allowClear
            />
          </Form.Item>
        </Col>

        <Col xs={12} sm={5}>
          <Form.Item label="Дом" name="houseNumber">
            <AutoComplete
              size="large"
              options={houseOptions}
              onSelect={handleHouseSelect}
              onChange={handleHouseChange}
              onBlur={() => {
                if (watchedHouse) triggerHouseResolve(watchedHouse);
              }}
              placeholder="№ дома"
              allowClear
            />
          </Form.Item>
        </Col>

        <Col xs={12} sm={5}>
          <Form.Item label="Квартира" name="apartment">
            <Input size="large" placeholder="Кв." allowClear />
          </Form.Item>
        </Col>
      </Row>

      {/* 3. Map block (exact Rieltor.ua flow) */}
      <div className="kh-map-caption-top">
        <span>Вы можете изменить положение метки на карте</span>
        <Button
          type="link"
          size="small"
          icon={showMap ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          onClick={() => setShowMap((v) => !v)}
          style={{ padding: 0, height: 'auto', fontSize: 13 }}
        >
          {showMap ? 'Скрыть карту' : 'Показать карту'}
        </Button>
      </div>

      {showMap ? (
        <KharkivMapWidget
          engine={engine}
          engineReady={engineReady}
          markerPos={markerPos}
          activeDistrict={watchedDistrict}
          activeMassif={watchedMassif}
          selectedStreetId={selectedStreetObj?.street_id || null}
          flyTarget={flyTarget}
          statusText={mapStatus}
          postCode={postCode}
          onPickPoint={handleMapPickPoint}
          onPickHouseDot={handleMapPickHouseDot}
          onPickJKDot={handleMapPickJKDot}
          onPickMetro={handleMapPickMetro}
        />
      ) : null}

      {/* 4. Админ. район + Район (Массив) */}
      <Row gutter={14}>
        <Col xs={24} sm={11}>
          <Form.Item
            label="Админ. район ХКВ *"
            name="adminDistrict"
            rules={[{ required: true, message: 'Выберите админ. район' }]}
          >
            <Select
              size="large"
              allowClear
              placeholder="Административный район"
              onChange={handleDistrictChange}
              options={DISTRICTS.map((d) => ({ value: d, label: d }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={13}>
          <Form.Item
            label="Район / Массив *"
            name="massif"
            rules={[{ required: true, message: 'Укажите массив / район' }]}
          >
            <AutoComplete
              size="large"
              options={massifOptions}
              onSelect={handleMassifSelect}
              onChange={(val) => {
                setMassifQuery(val);
                form.setFieldsValue({ massif: val });
              }}
              placeholder="Напр.: Аеропорт, Павлове поле, 522 м.р., Центр"
              allowClear
            />
          </Form.Item>

          {massifHint || nearbyMassifs.length > 0 ? (
            <div style={{ marginTop: -10, marginBottom: 14 }}>
              {massifHint ? <div className="r-field-hint">{massifHint}</div> : null}
              {nearbyMassifs.length > 0 ? (
                <div className="r-suggest-row">
                  {nearbyMassifs.map((m) => {
                    const active =
                      String(watchedMassif).trim().toLowerCase() === m.name.toLowerCase();
                    return (
                      <span
                        key={m.name}
                        className={`r-suggest-chip ${active ? 'is-active' : ''}`}
                        onClick={() => handleMassifSelect(m.name, { massifObj: m })}
                      >
                        {active ? '✓ ' : ''}
                        {m.name}
                        <span className="r-suggest-dist">
                          {m.inside ? 'в межах' : formatDist(m.dist)}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </Col>
      </Row>

      {/* 5. Метро */}
      <Form.Item label="Метро" name="metro">
        <Select
          size="large"
          showSearch
          allowClear
          placeholder="Станция метро"
          options={metroSelectOptions}
          filterOption={(input, option) =>
            (option?.searchText || option?.value || '')
              .toLowerCase()
              .includes(input.toLowerCase())
          }
        />
      </Form.Item>

      {metroHint || metroChips.length > 0 ? (
        <div style={{ marginTop: -10, marginBottom: 16 }}>
          {metroHint ? <div className="r-field-hint">{metroHint}</div> : null}
          {metroChips.length > 0 ? (
            <div className="r-suggest-row">
              {metroChips.map((m) => {
                const active = watchedMetro === m.name;
                return (
                  <span
                    key={m.name}
                    className={`r-suggest-chip ${active ? 'is-active' : ''}`}
                    onClick={() => {
                      form.setFieldsValue({ metro: m.name });
                      setMetroHint(formatMetroHint(m));
                    }}
                  >
                    🚇 {m.name} <span className="r-suggest-dist">{formatDist(m.dist)}</span>
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 6. Ориентир (Rieltor.ua rounded gray pills inside clean tall field) */}
      <Form.Item label="Ориентиры" name="landmarks">
        <Select
          size="large"
          mode="tags"
          className="r-tags-select"
          tokenSeparators={[',', ';']}
          placeholder="Выберите из списка ниже или впишите ориентир..."
          options={landmarkSelectOptions}
          allowClear
        />
      </Form.Item>

      {landmarkChips.length > 0 ? (
        <div className="r-suggest-row" style={{ marginTop: -6 }}>
          {landmarkChips.map((item) => {
            const active = (watchedLandmarks || []).some(
              (x) => x.toLowerCase() === item.name.toLowerCase()
            );
            return (
              <span
                key={item.name}
                className={`r-suggest-chip ${active ? 'is-active' : ''}`}
                onClick={() => toggleLandmarkTag(item.name)}
              >
                {active ? '✓ ' : '+ '}
                {item.name} <span className="r-suggest-dist">{formatDist(item.dist)}</span>
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
