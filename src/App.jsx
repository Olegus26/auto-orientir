import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Form,
  Row,
  Col,
  Input,
  Select,
  AutoComplete,
  Checkbox,
  Button,
  Space,
  Breadcrumb,
  DatePicker,
  Upload,
  Tooltip,
  Drawer,
  Tag,
  message,
} from 'antd';
import {
  IdcardOutlined,
  UserOutlined,
  FileSearchOutlined,
  UnorderedListOutlined,
  TableOutlined,
  HomeOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  InfoCircleOutlined,
  PhoneOutlined,
  DeleteOutlined,
  PlusOutlined,
  HistoryOutlined,
  FileTextOutlined,
  DownloadOutlined,
  LockOutlined,
  ReloadOutlined,
  SaveOutlined,
  CloseOutlined,
  ThunderboltOutlined,
  BgColorsOutlined,
} from '@ant-design/icons';
import { useAutoOrientir } from './hooks/useAutoOrientir.jsx';
import KharkivMapWidget from './components/KharkivMapWidget';
import RichTextEditor from './components/RichTextEditor.jsx';

const { TextArea } = Input;

const SECTIONS = [
  { id: 'sec-1', label: '1. Локация' },
  { id: 'sec-2', label: '2. Параметры' },
  { id: 'sec-3', label: '3. Цена и Продавец' },
  { id: 'sec-4', label: '4. Описание и Парсинг' },
  { id: 'sec-5', label: '5. Фото и Видео' },
];

const UA_GENITIVE_TYPE = {
  квартира: 'КВАРТИРИ',
  гостинка: 'ГОСТИНКИ',
  кімната: 'КІМНАТИ',
  будинок: 'БУДИНКУ',
  комерція: 'КОМЕРЦІЙНОГО ПРИМІЩЕННЯ',
  ділянка: 'ДІЛЯНКИ',
};

const UA_NOMINATIVE_TYPE = {
  квартира: 'квартира',
  гостинка: 'гостинка',
  кімната: 'кімната',
  будинок: 'будинок',
  комерція: 'комерційне приміщення',
  ділянка: 'земельна ділянка',
};

const UA_WALL_ADJ = {
  кирпич: 'цегляного',
  панель: 'панельного',
  монолит: 'монолітно-каркасного',
  газоблок: 'газоблочного',
  железобетон: 'залізобетонного',
};

const UA_CONDITION_TEXT = {
  жилое: 'у доброму житловому стані — охайна, можна одразу заїжджати та жити',
  'капитальный ремонт': 'з капітальним ремонтом — замінені комунікації, сучасне оздоблення',
  евроремонт: 'з якісним сучасним євроремонтом — не потребує жодних вкладень',
  'под ремонт': 'під ваш індивідуальний ремонт — чудова можливість зробити все на власний смак',
  строительное: 'у будівельному стані після забудовника — готова до втілення дизайн-проєкту',
};

const UA_BATHROOM_TEXT = {
  совмещенный: 'суміщений санвузол',
  раздельный: 'роздільний санвузол',
  '2 с/у': 'два санвузли',
  'на этаже': 'санвузол на поверсі',
};

const UA_LAYOUT_TEXT = {
  Раздельная: 'роздільне планування кімнат',
  Смежная: 'суміжне планування',
  'Смежно-раздельная': 'суміжно-роздільне планування',
  'Кухня-студия': 'формат кухні-студії та окремої спальні',
  Свободная: 'вільне планування простору',
};

function makeWatermarkedPhotoSvg(roomTitle, c1, c2, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="240" fill="url(#bg)"/>
    <rect x="26" y="24" width="116" height="138" fill="${accent}" opacity="0.32"/>
    <rect x="164" y="52" width="128" height="110" rx="3" fill="#ffffff" opacity="0.14"/>
    <line x1="0" y1="188" x2="320" y2="188" stroke="rgba(0,0,0,0.22)" stroke-width="2"/>
    <g opacity="0.72">
      <rect x="92" y="98" width="24" height="30" rx="2" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      <line x1="98" y1="105" x2="110" y2="105" stroke="#ffffff" stroke-width="1.5"/>
      <line x1="98" y1="112" x2="110" y2="112" stroke="#ffffff" stroke-width="1.5"/>
      <text x="124" y="111" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff" letter-spacing="0.6">ХАРКІВ</text>
      <text x="124" y="126" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff" letter-spacing="0.6">РІЄЛТЕР</text>
      <text x="124" y="137" font-family="Arial, sans-serif" font-size="9" fill="#ffffff" opacity="0.9">${roomTitle}</text>
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const INITIAL_PHOTOS = [
  { id: 'p1', url: makeWatermarkedPhotoSvg('корпорація', '#8a6d53', '#523d2b', '#c9a679') },
  { id: 'p2', url: makeWatermarkedPhotoSvg('корпорація', '#785042', '#472c23', '#b87d68') },
  { id: 'p3', url: makeWatermarkedPhotoSvg('корпорація', '#948671', '#594e3f', '#cbbba2') },
  { id: 'p4', url: makeWatermarkedPhotoSvg('корпорація', '#69736c', '#3c453f', '#8fa396') },
  { id: 'p5', url: makeWatermarkedPhotoSvg('корпорація', '#9c7c58', '#5e472f', '#d4b387') },
  { id: 'p6', url: makeWatermarkedPhotoSvg('корпорація', '#8f8578', '#575046', '#cfc4b4') },
  { id: 'p7', url: makeWatermarkedPhotoSvg('корпорація', '#9e7856', '#61462d', '#deb892') },
  { id: 'p8', url: makeWatermarkedPhotoSvg('корпорація', '#788582', '#46524f', '#a8bab6') },
];

const PARSER_RAW_TEXT =
  'Продам однокомнатную квартиру. Район аэропорта.9-ти этажный дом, квартира на 3-м этаже, 36м 2, зал-20м2, большая кухня - 11 м2, есть коридор и совмещенный санузел. В квартире есть кондиционер, бойлер, стиральная машинка- автомат На этаже общий тамбур на 6 квартир закрывается на замок. Подъезд также закрывается на замок. Очень чистый и подъезд и тамбур в доме. Соседи приличные аккуратные люди. Рядом с домом остановка маршрутки ,также магазин АТБ и другие магазины, аптеки. Во дворе стоянка для транспорта, хорошая детская площадка. Стоимость 25 тыс.у.е. https://www.olx.ua/d/obyavlenie/prodam-odnokomnatnuyu-kvartiru-v-g-harkove-IDUicNx.html';

const PARSER_URL =
  'https://www.olx.ua/d/obyavlenie/prodam-odnokomnatnuyu-kvartiru-v-g-harkove-IDUicNx.html';

const INITIAL_FORM_VALUES = {
  dealType: 'Продажа',
  objectType: 'квартира',
  city: 'Харьков',
  metro: 'Нет',
  orientir: 'Нет',
  jk: 'Нет',
  jkClass: 'Нет',
  objectStatus: 'Нет',
  isRedLine: false,
  isReconstruction: false,
  isBasement: false,
  isBargain: false,
  isUrgent: false,
  isDeposit: false,
  isSold: false,
  phones: [],
  postponeUntil: null,
};

export default function App() {
  const [form] = Form.useForm();
  const [photos, setPhotos] = useState(INITIAL_PHOTOS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSec, setActiveSec] = useState('sec-1');

  const ao = useAutoOrientir(form);

  useEffect(() => {
    form.setFieldsValue(INITIAL_FORM_VALUES);
  }, [form]);

  const navLockRef = useRef({ active: false, timer: null });

  useEffect(() => {
    const lock = navLockRef.current;
    const onScroll = () => {
      // Пока страницу везёт после клика по меню — активный пункт не трогаем,
      // иначе панель дёргается, пролистывая промежуточные секции
      if (lock.active) {
        clearTimeout(lock.timer);
        lock.timer = setTimeout(() => {
          lock.active = false;
        }, 150);
        return;
      }
      let current = 'sec-1';
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
      if (atBottom) {
        // Внизу страницы последняя секция может быть короткой и не доехать до верха экрана
        current = SECTIONS[SECTIONS.length - 1].id;
      } else {
        for (const s of SECTIONS) {
          const el = document.getElementById(s.id);
          if (el && el.getBoundingClientRect().top <= 120) current = s.id;
        }
      }
      setActiveSec(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      clearTimeout(lock.timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Активная кнопка меню всегда видна: двигаем ТОЛЬКО горизонтальный скролл меню,
  // не трогая вертикальный скролл страницы (иначе «дёргается»)
  useEffect(() => {
    const btn = document.querySelector('.crm-quick-btn.is-active');
    const nav = btn && btn.parentElement;
    if (!nav || nav.scrollWidth <= nav.clientWidth) return;
    const target = btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) / 2;
    nav.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [activeSec]);

  const scrollToSection = (id) => {
    const lock = navLockRef.current;
    setActiveSec(id);
    const el = document.getElementById(id);
    if (!el) return;
    lock.active = true;
    clearTimeout(lock.timer);
    // страховка: если страница уже на месте и scroll-событий не будет
    lock.timer = setTimeout(() => {
      lock.active = false;
    }, 900);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const watchedPrice = Form.useWatch('price', form);
  const watchedTotalArea = Form.useWatch('totalArea', form);
  const watchedTitle = Form.useWatch('title', form) || '1-кімнатна гостинка, Аеропорт';
  const watchedIsDeposit = Form.useWatch('isDeposit', form);
  const watchedIsSold = Form.useWatch('isSold', form);

  const pricePerSqm = useMemo(() => {
    const rawP = parseFloat(String(watchedPrice || '').replace(',', '.'));
    const rawA = parseFloat(String(watchedTotalArea || '').replace(',', '.'));
    if (!rawP || !rawA || rawA <= 0) return '';
    const fullUsd = rawP < 1000 ? rawP * 1000 : rawP;
    return `$${Math.round(fullUsd / rawA)}`;
  }, [watchedPrice, watchedTotalArea]);

  // 1-Click Clean Title Generator (literate Ukrainian, portal-safe without emojis)
  const handleGenerateTitle = () => {
    const v = form.getFieldsValue();
    const typeLabel = UA_NOMINATIVE_TYPE[v.objectType] || v.objectType || 'квартира';
    const roomPart =
      v.rooms && v.objectType !== 'будинок' && v.objectType !== 'ділянка'
        ? `${v.rooms}-кімнатна `
        : '';
    const areaPart = v.totalArea ? ` ${parseFloat(v.totalArea)} м²` : '';

    const locParts = [];
    if (v.jk && v.jk !== 'Нет') locParts.push(v.jk);
    if (v.rayon) locParts.push(v.rayon);
    if (v.metro && v.metro !== 'Нет') {
      locParts.push(`м. ${v.metro}`);
    } else if (v.street) {
      locParts.push(v.street);
    }

    const cleanTitle = `${roomPart}${typeLabel}${areaPart}${locParts.length ? `, ${locParts.join(', ')}` : ''
      }`;
    form.setFieldsValue({ title: cleanTitle });
    message.success('Заголовок сформовано');
  };

  // 1-Click Rich Emoji Description Generator (standardized agency style)
  const handleGenerateDescription = () => {
    const v = form.getFieldsValue();
    const isRent = v.dealType === 'Аренда';
    const dealCap = isRent ? 'ОРЕНДА' : 'ПРОДАЖ';
    const typeGen = UA_GENITIVE_TYPE[v.objectType] || 'КВАРТИРИ';
    const typeNom = UA_NOMINATIVE_TYPE[v.objectType] || 'квартира';
    const roomCap =
      v.rooms && v.objectType !== 'будинок' && v.objectType !== 'ділянка'
        ? `${v.rooms}-КІМНАТНОЇ `
        : '';
    const roomNom =
      v.rooms && v.objectType !== 'будинок' && v.objectType !== 'ділянка'
        ? `${v.rooms}-кімнатна `
        : '';

    const headBadges = [
      v.jk && v.jk !== 'Нет' ? v.jk.toUpperCase() : '',
      v.rayon ? v.rayon.toUpperCase() : '',
      v.street ? v.street.toUpperCase() : '',
    ].filter(Boolean);

    const blocks = [];

    // 1. Bold Headline
    blocks.push(
      `<p><strong>🏡 ${dealCap} ${roomCap}${typeGen}${headBadges.length ? ` | ${headBadges.join(' | ')}` : ''
      }</strong></p>`
    );
    blocks.push('<p><br/></p>');

    // 2. Lead & Location
    const areaTxt = v.totalArea ? ` площею <strong>${parseFloat(v.totalArea)} м²</strong>` : '';
    const rayonTxt = v.rayon ? ` у районі <strong>${v.rayon}</strong>` : '';
    blocks.push(
      `<p>✨ Пропонується ${isRent ? 'в оренду' : 'до продажу'} затишна ${roomNom}${typeNom}${areaTxt}${rayonTxt}!</p>`
    );

    if (v.jk && v.jk !== 'Нет') {
      const clsTxt =
        v.jkClass && v.jkClass !== 'Нет' ? ` (клас комплексу — ${v.jkClass})` : '';
      blocks.push(`<p>🏙 Сучасний житловий комплекс <strong>${v.jk}</strong>${clsTxt}.</p>`);
    }

    if (v.street) {
      const addrStr = `${v.street}${v.houseNumber ? `, ${v.houseNumber}` : ''}`;
      blocks.push(
        `<p>📍 Локація: <strong>${addrStr}</strong> — зручна транспортна розв'язка та розвинена інфраструктура поруч.</p>`
      );
    }

    if (v.metro && v.metro !== 'Нет') {
      blocks.push(
        `<p>🚇 У пішій доступності станція метро <strong>«${v.metro}»</strong>.</p>`
      );
    }

    if (v.orientir && v.orientir !== 'Нет') {
      blocks.push(`<p>🧭 Орієнтири поруч: ${v.orientir}.</p>`);
    }

    if (v.floor && v.totalFloors) {
      const wallAdj = UA_WALL_ADJ[v.wallMaterial] ? ` ${UA_WALL_ADJ[v.wallMaterial]}` : '';
      blocks.push(
        `<p>🏢 Об'єкт розташований на <strong>${v.floor} поверсі ${v.totalFloors}-поверхового</strong>${wallAdj} будинку.</p>`
      );
    }

    // 3. Layout & Condition
    blocks.push('<p><br/></p>');
    blocks.push('<p><strong>📐 Планування та характеристики:</strong></p>');
    if (v.totalArea) {
      blocks.push(`<p>• загальна площа — <strong>${parseFloat(v.totalArea)} м²</strong></p>`);
    }
    if (v.livingArea) {
      blocks.push(`<p>• житлова площа — <strong>${parseFloat(v.livingArea)} м²</strong></p>`);
    }
    if (v.kitchenArea) {
      blocks.push(`<p>• площа кухні — <strong>${parseFloat(v.kitchenArea)} м²</strong> 🍳</p>`);
    }
    if (v.layoutType && UA_LAYOUT_TEXT[v.layoutType]) {
      blocks.push(`<p>• ${UA_LAYOUT_TEXT[v.layoutType]}</p>`);
    }
    if (v.bathroomType && UA_BATHROOM_TEXT[v.bathroomType]) {
      blocks.push(`<p>• ${UA_BATHROOM_TEXT[v.bathroomType]}</p>`);
    }
    if (v.balconyType && v.balconyType !== '-' && v.balconyType !== 'нет') {
      blocks.push(`<p>• наявність балкона / лоджії: ${v.balconyType}</p>`);
    }

    const condPhrase = UA_CONDITION_TEXT[v.condition] || '';
    if (condPhrase) {
      blocks.push(`<p>🛋 Квартира ${condPhrase}.</p>`);
    }

    // 4. Programs & Deal Terms
    const dealNotes = [];
    if (v.eVidnovlennia === 'Так') {
      dealNotes.push('✅ Можливий продаж за програмою <strong>єВідновлення</strong> (сертифікат)!');
    }
    if (v.eOselia === 'Так') {
      dealNotes.push('✅ Підходить під державну програму іпотеки <strong>єОселя</strong>!');
    }
    if (v.isUrgent) {
      dealNotes.push('🔥 Терміновий продаж — вигідна пропозиція на ринку!');
    }
    if (v.isBargain) {
      dealNotes.push('💬 Реальному покупцю — приємний торг на місці.');
    }

    if (dealNotes.length > 0) {
      blocks.push('<p><br/></p>');
      blocks.push('<p><strong>📄 Умови угоди:</strong></p>');
      dealNotes.forEach((line) => blocks.push(`<p>${line}</p>`));
    }

    // 5. Call to action
    blocks.push('<p><br/></p>');
    blocks.push(
      '<p><strong>📞 Телефонуйте та домовляйтеся про перегляд у зручний для вас час!</strong></p>'
    );

    form.setFieldsValue({ fullSiteDescription: blocks.join('') });
    message.success('Опис красиво сформовано за полями картки');
  };

  return (
    <div className="crm-layout">
      {/* FIXED 80px DARK LEFT SIDER */}
      <aside className="crm-sider">
        <div className="crm-sider-icons">
          <div className="crm-sider-item">
            <IdcardOutlined />
          </div>
          <div className="crm-sider-item">
            <UserOutlined />
          </div>
          <div className="crm-sider-item">
            <FileSearchOutlined />
          </div>
          <div className="crm-sider-item active">
            <UnorderedListOutlined />
          </div>
          <div className="crm-sider-item">
            <TableOutlined />
          </div>
          <div className="crm-sider-item">
            <HomeOutlined />
          </div>
        </div>
        <div className="crm-sider-trigger" onClick={() => setMobileMenuOpen(true)}>
          <MenuUnfoldOutlined />
        </div>
      </aside>

      {/* MOBILE DRAWER MENU */}
      <Drawer
        placement="left"
        width={260}
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        styles={{
          body: { background: '#001529', padding: 0, display: 'flex', flexDirection: 'column' },
          header: { display: 'none' },
        }}
      >
        <div style={{ flex: 1, paddingTop: 12, overflowY: 'auto' }}>
          {[
            { icon: <IdcardOutlined />, label: 'Сотрудники' },
            { icon: <UserOutlined />, label: 'Клиенты' },
            { icon: <FileSearchOutlined />, label: 'Посредники' },
            { icon: <UnorderedListOutlined />, label: 'Недвижимость', active: true },
            { icon: <TableOutlined />, label: 'База знань' },
            { icon: <HomeOutlined />, label: 'Кабинет (сайт)' },
          ].map((item) => (
            <div
              key={item.label}
              onClick={() => setMobileMenuOpen(false)}
              style={{
                height: 48,
                padding: '0 24px',
                color: item.active ? '#fff' : 'rgba(255,255,255,0.7)',
                background: item.active ? '#1677ff' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            height: 56,
            background: '#002140',
            color: 'rgba(255,255,255,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            cursor: 'pointer',
            borderTop: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <MenuFoldOutlined />
        </div>
      </Drawer>

      {/* MAIN CONTENT AREA */}
      <div className="crm-main">
        {/* STICKY TOP WHITE BAR */}
        <header className="crm-topbar">
          <div className="crm-topbar-left">
            <Button
              type="text"
              icon={<MenuOutlined />}
              className="crm-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
            />
          </div>

          <nav className="crm-quick-nav">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`crm-quick-btn ${activeSec === s.id ? 'is-active' : ''}`}
                onClick={() => scrollToSection(s.id)}
              >
                <span className="crm-quick-num">{s.label.split('.')[0]}</span>
                <span className="crm-quick-txt">{s.label.replace(/^\d+\.\s*/, '')}</span>
              </button>
            ))}
          </nav>

          <div className="crm-topbar-right">
            <div className="crm-user-pill">
              <UserOutlined style={{ color: '#1677ff' }} />
              <span>Омельченко1</span>
            </div>
          </div>
        </header>

        {/* CENTERED SINGLE-COLUMN CONTAINER */}
        <div className="crm-centered-wrap">
          {/* CLEAN PAGE HEADER WITHOUT VISUAL NOISE */}
          <div className="crm-page-header">
            <Breadcrumb
              items={[
                {
                  title: (
                    <a href="#main" onClick={(e) => e.preventDefault()}>
                      Главная
                    </a>
                  ),
                },
                { title: 'Недвижимость' },
              ]}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="crm-page-title">{watchedTitle}</h1>
              {watchedIsSold ? <Tag color="error">ПРОДАНО</Tag> : null}
              {!watchedIsSold && watchedIsDeposit ? <Tag color="warning">ЗАДАТОК</Tag> : null}
            </div>

            <div className="crm-page-meta">
              <span>
                ID объекта: <strong>1322494</strong> (
                <a href="#site" onClick={(e) => e.preventDefault()} style={{ color: '#1677ff' }}>
                  посмотреть на сайте
                </a>
                )
              </span>
            </div>
          </div>

          <Form
            form={form}
            layout="vertical"
            className="crm-exact-form"
            requiredMark={(label, { required }) => (
              <>
                {required ? <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span> : null}
                {label}
              </>
            )}
          >
            {/* ================= 1. АДРЕС И ЛОКАЦИЯ ОБЪЕКТА ================= */}
            <section id="sec-1" className="crm-white-card">
              <div className="crm-card-head">
                <span className="crm-card-num">1</span>
                <span className="crm-card-head-title">Адрес и Локация объекта</span>
              </div>

              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    label="Аренда / продажа"
                    name="dealType"
                    rules={[{ required: true }]}
                  >
                    <Select
                      options={[
                        { value: 'Продажа', label: 'Продажа' },
                        { value: 'Аренда', label: 'Аренда' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={8}>
                  <Form.Item
                    label="Тип объекта"
                    name="objectType"
                    rules={[{ required: true }]}
                  >
                    <Select
                      options={[
                        { value: 'квартира', label: 'квартира' },
                        { value: 'гостинка', label: 'гостинка' },
                        { value: 'кімната', label: 'кімната' },
                        { value: 'будинок', label: 'будинок' },
                        { value: 'комерція', label: 'комерція' },
                        { value: 'ділянка', label: 'ділянка' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={8}>
                  <Form.Item
                    label="Город"
                    name="city"
                    rules={[{ required: true }]}
                  >
                    <Select
                      options={[
                        { value: 'Харьков', label: 'Харьков' },
                        { value: 'Пригород', label: 'Пригород' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label={
                      <Space size={6} wrap>
                        <span>Улица</span>
                        {ao.selectedStreetObj?.old_names?.length ? (
                          <span style={{ fontSize: 12.5, color: '#8c8c8c', fontWeight: 400 }}>
                            (колиш. {ao.selectedStreetObj.old_names[0]})
                          </span>
                        ) : null}
                      </Space>
                    }
                    name="street"
                    rules={[{ required: true, message: 'Укажите улицу' }]}
                  >
                    <AutoComplete
                      options={ao.streetOptions}
                      onSelect={ao.handleStreetSelect}
                      onChange={ao.handleStreetChange}
                      placeholder="Введите улицу"
                      allowClear
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={6}>
                  <Form.Item
                    label="Номер дома"
                    name="houseNumber"
                    rules={[{ required: true, message: 'Дом' }]}
                  >
                    <AutoComplete
                      options={ao.houseOptions}
                      onSelect={ao.handleHouseSelect}
                      onChange={ao.handleHouseChange}
                      onBlur={() => {
                        if (ao.watchedHouse) ao.triggerHouseResolve(ao.watchedHouse);
                      }}
                      placeholder="Дом"
                      allowClear
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={6}>
                  <Form.Item label="Номер кв." name="apartmentNumber">
                    <Input placeholder="Кв." />
                  </Form.Item>
                </Col>
              </Row>

              {/* Карта в пропорции 16:9 на ПК и компактно 16:10 на телефоне + контуры района и массива */}
              <KharkivMapWidget
                engine={ao.engine}
                engineReady={ao.engineReady}
                markerPos={ao.markerPos}
                flyTarget={ao.flyTarget}
                activeDistrict={ao.activeUaDistrict}
                activeMassif={ao.activeMassifName}
              />

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label="Админ. район" name="adminDistrictOlx">
                    <Input disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item label="Район (Массив)" name="rayon">
                    <Input disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label="Метро" name="metro">
                    <Input disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item label="Ориентир" name="orientir">
                    <Input disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>
              </Row>

              {/* ЖК + Класс ЖК (ровная симметричная пара заблокированных полей) */}
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label="ЖК" name="jk" style={{ marginBottom: 0 }}>
                    <Input disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item label="Класс ЖК" name="jkClass" style={{ marginBottom: 0 }}>
                    <Input disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>
              </Row>
            </section>

            {/* ================= 2. ПАРАМЕТРЫ ОБЪЕКТА И ДОМА ================= */}
            <section id="sec-2" className="crm-white-card">
              <div className="crm-card-head">
                <span className="crm-card-num">2</span>
                <span className="crm-card-head-title">Параметры объекта и Дома</span>
              </div>

              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    label="Комнат"
                    name="rooms"
                    rules={[{ required: true }]}
                  >
                    <Select
                      options={['1', '2', '3', '4', '5', '6+'].map((r) => ({
                        value: r,
                        label: r,
                      }))}
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item
                    label="Этаж"
                    name="floor"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item
                    label="Этажность"
                    name="totalFloors"
                  >
                    <Input readOnly disabled />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    label="Общая площадь, м²"
                    name="totalArea"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item
                    label="Жилая площадь, м²"
                    name="livingArea"
                    rules={[{ required: true }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item label="Площадь кухни, м²" name="kitchenArea">
                    <Input />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label="Планування кімнат" name="layoutType">
                    <Select
                      allowClear
                      placeholder="Выберите планировку"
                      options={[
                        { value: 'Раздельная', label: 'Раздельная' },
                        { value: 'Смежная', label: 'Смежная' },
                        { value: 'Смежно-раздельная', label: 'Смежно-раздельная' },
                        { value: 'Кухня-студия', label: 'Кухня-студия' },
                        { value: 'Свободная', label: 'Свободная' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item
                    label="Состояние"
                    name="condition"
                    rules={[{ required: true }]}
                  >
                    <Select
                      options={[
                        { value: 'жилое', label: 'жилое' },
                        { value: 'капитальный ремонт', label: 'капитальный ремонт' },
                        { value: 'евроремонт', label: 'евроремонт' },
                        { value: 'под ремонт', label: 'под ремонт' },
                        { value: 'строительное', label: 'строительное' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item label="Удобства (с/у)" name="bathroomType">
                    <Select
                      options={[
                        { value: 'совмещенный', label: 'совмещенный' },
                        { value: 'раздельный', label: 'раздельный' },
                        { value: '2 с/у', label: '2 с/у' },
                        { value: 'на этаже', label: 'на этаже' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={12}>
                  <Form.Item label="Балкон" name="balconyType">
                    <Select
                      options={[
                        { value: '-', label: '-' },
                        { value: 'балкон', label: 'балкон' },
                        { value: 'лоджия', label: 'лоджия' },
                        { value: '2 балкона', label: '2 балкона' },
                        { value: 'балкон + лоджия', label: 'балкон + лоджия' },
                        { value: 'нет', label: 'нет' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item label="Тип будинку" name="buildingType">
                    <Select
                      allowClear
                      options={[
                        { value: 'Спецпроект', label: 'Спецпроект' },
                        { value: 'Чешка', label: 'Чешка' },
                        { value: 'Полька', label: 'Полька' },
                        { value: 'Улучшенка', label: 'Улучшенка' },
                        { value: 'Сталинка', label: 'Сталинка' },
                        { value: 'Хрущевка', label: 'Хрущевка' },
                        { value: 'Новострой', label: 'Новострой' },
                        { value: 'Гостинка', label: 'Гостинка' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item
                    label="Материал стен"
                    name="wallMaterial"
                    rules={[{ required: true }]}
                  >
                    <Select
                      options={[
                        { value: 'кирпич', label: 'кирпич' },
                        { value: 'панель', label: 'панель' },
                        { value: 'монолит', label: 'монолит' },
                        { value: 'газоблок', label: 'газоблок' },
                        { value: 'железобетон', label: 'железобетон' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item label="Год постройки" name="buildYear">
                    <Input placeholder="Напр. 1986" />
                  </Form.Item>
                </Col>
              </Row>

              <div className="crm-checkbox-strip">
                <Row gutter={16}>
                  <Col xs={24} sm={8}>
                    <Form.Item name="isRedLine" valuePropName="checked" noStyle>
                      <Checkbox>Красная линия</Checkbox>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="isReconstruction" valuePropName="checked" noStyle>
                      <Checkbox>Реконструкция</Checkbox>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="isBasement" valuePropName="checked" noStyle>
                      <Checkbox>Цокольный этаж (подвал)</Checkbox>
                    </Form.Item>
                  </Col>
                </Row>
              </div>
            </section>

            {/* ================= 3. ЦЕНА, УСЛОВИЯ И КОНТАКТЫ ПРОДАВЦА ================= */}
            <section id="sec-3" className="crm-white-card">
              <div className="crm-card-head">
                <span className="crm-card-num">3</span>
                <span className="crm-card-head-title">Цена, Условия и Контакты продавца</span>
              </div>

              <Row gutter={16}>
                <Col xs={24} sm={9}>
                  <Form.Item
                    label={
                      <Space size={5}>
                        <span>Цена</span>
                        <Tooltip title="В тыс. $ (например 21.0 = $21 000)">
                          <InfoCircleOutlined style={{ color: 'rgba(0,0,0,0.45)' }} />
                        </Tooltip>
                      </Space>
                    }
                    name="price"
                    rules={[{ required: true, message: 'Укажите цену' }]}
                  >
                    <Input />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={7}>
                  <Form.Item label="Цена за м²">
                    <Input value={pricePerSqm} disabled className="crm-locked-input" />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <div className="crm-field-label-plain">Условия цены</div>
                  <div className="crm-stage-box">
                    <Form.Item name="isBargain" valuePropName="checked" noStyle>
                      <Checkbox>Торг</Checkbox>
                    </Form.Item>
                    <Form.Item name="isUrgent" valuePropName="checked" noStyle>
                      <Checkbox>Срочно</Checkbox>
                    </Form.Item>
                  </div>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    label="Статус объекта"
                    name="objectStatus"
                    rules={[{ required: true, message: 'Выберите статус' }]}
                  >
                    <Select
                      options={[
                        { value: '', label: '\u00A0' },
                        { value: 'Нет', label: 'Нет' },
                        { value: 'Фото', label: 'Фото' },
                        { value: 'Посредник', label: 'Посредник' },
                        { value: 'Фото посредника', label: 'Фото посредника' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item label="єОселя" name="eOselia">
                    <Select
                      options={[
                        { value: '-', label: '-' },
                        { value: 'Так', label: 'Так' },
                        { value: 'Ні', label: 'Ні' },
                      ]}
                    />
                  </Form.Item>
                </Col>

                <Col xs={12} sm={8}>
                  <Form.Item label="єВідновлення" name="eVidnovlennia">
                    <Select
                      options={[
                        { value: '-', label: '-' },
                        { value: 'Так', label: 'Так' },
                        { value: 'Ні', label: 'Ні' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>

              {/* Телефоны — по 2 номера в ряд, 3-й переходит на новую строку */}
              <Form.List name="phones">
                {(fields, { add, remove }) => (
                  <div>
                    <div className="crm-field-label-plain">Телефон</div>
                    <div className="crm-phones-grid">
                      {fields.map((field) => (
                        <div key={field.key} className="crm-phone-cell">
                          <Form.Item {...field} noStyle>
                            <Input className="crm-phone-short-input" placeholder="099..." />
                          </Form.Item>
                          <Button icon={<PhoneOutlined />} />
                          <Button
                            icon={<DeleteOutlined />}
                            onClick={() => {
                              if (fields.length > 1) remove(field.name);
                              else form.setFieldValue(['phones', 0], '');
                            }}
                          />
                        </div>
                      ))}

                      <Button
                        icon={<PlusOutlined />}
                        onClick={() => add('')}
                        className="crm-phone-add-btn"
                      >
                        Добавить телефон
                      </Button>
                    </div>
                  </div>
                )}
              </Form.List>
            </section>

            {/* ================= 4. ОПИСАНИЕ, ПАРСИНГ И СЛУЖЕБНЫЕ ДАННЫЕ ================= */}
            <section id="sec-4" className="crm-white-card">
              <div className="crm-card-head">
                <span className="crm-card-num">4</span>
                <span className="crm-card-head-title">Описание, Парсинг и Заметки</span>
              </div>

              {/* Title + кнопка автоформирования чистого заголовка */}
              <div className="crm-label-with-btn">
                <span className="crm-req-label">
                  <span style={{ color: '#ff4d4f', marginRight: 4 }}>*</span>
                  Title
                </span>
                <Button
                  size="small"
                  type="primary"
                  ghost
                  icon={<ThunderboltOutlined />}
                  onClick={handleGenerateTitle}
                >
                  Сформировать заголовок
                </Button>
              </div>
              <Form.Item
                name="title"
                rules={[{ required: true, message: 'Заполните Title' }]}
              >
                <Input />
              </Form.Item>

              {/* Полное описание для сайта + кнопка красивого автоописания со смайликами */}
              <div className="crm-label-with-btn">
                <span className="crm-req-label">Полное описание для сайта</span>
                <Button
                  size="small"
                  type="primary"
                  ghost
                  icon={<BgColorsOutlined />}
                  onClick={handleGenerateDescription}
                >
                  Сформировать описание
                </Button>
              </div>
              <Form.Item name="fullSiteDescription">
                <RichTextEditor />
              </Form.Item>

              <div className="crm-field-label-plain">Описание с парсинга</div>
              <div className="crm-readonly-box" style={{ marginBottom: 14 }}>
                {PARSER_RAW_TEXT}
              </div>

              <div className="crm-field-label-plain">Парсинг с источника</div>
              <div className="crm-source-link-box">
                <a href={PARSER_URL} target="_blank" rel="noreferrer">
                  {PARSER_URL}
                </a>
              </div>

              <Form.Item label="Скрытая информация" name="hiddenInfo">
                <TextArea rows={3} />
              </Form.Item>

              {/* Служебный ряд: Отложить до + Этап сделки (Задаток / Продано) + Ведет объект */}
              <Row gutter={16}>
                <Col xs={24} sm={7}>
                  <Form.Item label="Отложить до" name="postponeUntil" style={{ marginBottom: 0 }}>
                    <DatePicker
                      style={{ width: '100%' }}
                      format="DD.MM.YYYY"
                      placeholder="Выберите дату"
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} sm={8}>
                  <div className="crm-field-label-plain">Этап закрытия</div>
                  <div className="crm-stage-box">
                    <Form.Item name="isDeposit" valuePropName="checked" noStyle>
                      <Checkbox>Задаток</Checkbox>
                    </Form.Item>
                    <Form.Item name="isSold" valuePropName="checked" noStyle>
                      <Checkbox>Продано</Checkbox>
                    </Form.Item>
                  </div>
                </Col>

                <Col xs={24} sm={9}>
                  <div className="crm-field-label-plain">Ведет объект</div>
                  <div className="crm-agent-field">
                    <span style={{ fontWeight: 500 }}>Легуша Сергій Васильович</span>
                  </div>
                </Col>
              </Row>
            </section>

            {/* ================= 5. ФОТОГРАФИИ И ВИДЕО ОБЪЕКТА ================= */}
            <section id="sec-5" className="crm-white-card">
              <div className="crm-card-head">
                <span className="crm-card-num">5</span>
                <span className="crm-card-head-title">Фотографии и Видео объекта</span>
              </div>

              <div className="crm-photos-grid" style={{ marginBottom: 18 }}>
                {photos.map((p) => (
                  <div key={p.id} className="crm-photo-item">
                    <img src={p.url} alt="Фото объекта" />
                    <button
                      type="button"
                      className="crm-photo-remove"
                      onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== p.id))}
                      title="Удалить фото"
                    >
                      <CloseOutlined />
                    </button>
                  </div>
                ))}

                <Upload
                  multiple
                  showUploadList={false}
                  beforeUpload={(file) => {
                    const url = URL.createObjectURL(file);
                    setPhotos((prev) => [...prev, { id: `${Date.now()}-${file.name}`, url }]);
                    return false;
                  }}
                >
                  <div className="crm-photo-add-box">
                    <PlusOutlined style={{ fontSize: 22 }} />
                    <span>Добавить фото</span>
                  </div>
                </Upload>
              </div>

              <Form.Item label="Видео" name="video" style={{ marginBottom: 0 }}>
                <Input placeholder="Вставьте ссылку на видео..." />
              </Form.Item>
            </section>
          </Form>
        </div>

        {/* НИЖНЯЯ ПАНЕЛЬ: ВЫСОТА 80px = ШИРИНА БОКОВОЙ ПАНЕЛИ (80px), ЕДИНЫЙ РАЗМЕР ТЕКСТА 15px */}
        <footer className="crm-action-bar">
          <Space size={12} className="crm-bar-secondary">
            <Button icon={<HistoryOutlined />} title="История изменений"><span className="crm-btn-txt">История изменений</span></Button>
            <Button icon={<FileTextOutlined />} title="Шаблон для OLX"><span className="crm-btn-txt">Шаблон для OLX</span></Button>
            <Button icon={<DownloadOutlined />} title="Скачать фото"><span className="crm-btn-txt">Скачать фото</span></Button>
          </Space>

          <Space size={12} className="crm-bar-primary">
            <Button icon={<LockOutlined />} title="Взять в работу"><span className="crm-btn-txt">Взять в работу</span></Button>
            <Button icon={<ReloadOutlined />} disabled title="Сбросить">
              <span className="crm-btn-txt">Сбросить</span>
            </Button>
            <Button type="primary" icon={<SaveOutlined />} disabled>
              Сохранить
            </Button>
          </Space>
        </footer>
      </div>
    </div>
  );
}
