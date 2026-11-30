import React, { useEffect, useRef, useState } from 'react';
import { Select, Dropdown, Tooltip } from 'antd';
import {
  UndoOutlined,
  RedoOutlined,
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  LinkOutlined,
  SmileOutlined,
  FontColorsOutlined,
  BgColorsOutlined,
  PlusOutlined,
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';

const REALTY_EMOJIS = [
  '🏡', '✨', '📍', '🏢', '📐', '🛋', '🔌', '❄️', '🔥', '🧺',
  '🔒', '🚗', '🅿️', '🎠', '🚌', '🛒', '💊', '💫', '📞', '💰',
  '🚇', '🔑', '📄', '✅',
];

const TEXT_COLORS = [
  '#141414', '#cf1322', '#d46b08', '#389e0d', '#1677ff', '#722ed1', '#595959',
];

export function plainTextToHtml(text) {
  if (!text) return '';
  if (/<[a-z][\s\S]*>/i.test(text)) return text;
  return text
    .split('\n')
    .map((line) => {
      const escaped = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      if (!escaped.trim()) return '<p><br/></p>';
      if (/^(🏡|📐|🔌|🔒|🚗|💫|📞|📄)/.test(escaped.trim())) {
        return `<p><strong>${escaped}</strong></p>`;
      }
      return `<p>${escaped}</p>`;
    })
    .join('');
}

export default function RichTextEditor({ value, onChange }) {
  const editorRef = useRef(null);
  const lastEmittedRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [blockType, setBlockType] = useState('P');
  const [fontName, setFontName] = useState('Arial');
  const [fontSizePx, setFontSizePx] = useState('15px');

  // Sync both initial value AND external generator updates without breaking cursor while typing
  useEffect(() => {
    if (!editorRef.current || value === undefined) return;
    if (value !== lastEmittedRef.current) {
      const html = plainTextToHtml(value);
      editorRef.current.innerHTML = html;
      lastEmittedRef.current = value;
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastEmittedRef.current = html;
    onChange?.(html);
  };

  const exec = (cmd, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    emitChange();
  };

  const insertTextAtCursor = (txt) => {
    editorRef.current?.focus();
    document.execCommand('insertText', false, txt);
    emitChange();
  };

  const applyFontSize = (pxVal) => {
    setFontSizePx(pxVal);
    editorRef.current?.focus();
    const map = { '13px': '2', '15px': '3', '18px': '4', '22px': '5' };
    document.execCommand('fontSize', false, map[pxVal] || '3');
    emitChange();
  };

  const transformSelectionCase = (mode) => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const selected = sel.toString();
    if (!selected) return;
    const next = mode === 'upper' ? selected.toUpperCase() : selected.toLowerCase();
    document.execCommand('insertText', false, next);
    emitChange();
  };

  return (
    <div className={`crm-rte ${focused ? 'is-focused' : ''}`}>
      <div className="crm-rte-toolbar" onMouseDown={(e) => e.preventDefault()}>
        <Tooltip title="Отменить">
          <button type="button" className="crm-rte-btn" onClick={() => exec('undo')}>
            <UndoOutlined />
          </button>
        </Tooltip>
        <Tooltip title="Повторить">
          <button type="button" className="crm-rte-btn" onClick={() => exec('redo')}>
            <RedoOutlined />
          </button>
        </Tooltip>

        <span className="crm-rte-sep" />

        <Select
          size="small"
          variant="filled"
          value={blockType}
          style={{ width: 102 }}
          onChange={(val) => {
            setBlockType(val);
            exec('formatBlock', val);
          }}
          options={[
            { value: 'P', label: 'Normal' },
            { value: 'H3', label: 'Заголовок 1' },
            { value: 'H4', label: 'Заголовок 2' },
          ]}
        />

        <Select
          size="small"
          variant="borderless"
          value={fontName}
          style={{ width: 90 }}
          onChange={(val) => {
            setFontName(val);
            exec('fontName', val);
          }}
          options={[
            { value: 'Arial', label: 'T Arial' },
            { value: 'Segoe UI', label: 'Segoe UI' },
            { value: 'Georgia', label: 'Georgia' },
            { value: 'Tahoma', label: 'Tahoma' },
          ]}
        />

        <Select
          size="small"
          variant="borderless"
          value={fontSizePx}
          style={{ width: 68 }}
          onChange={applyFontSize}
          options={[
            { value: '13px', label: '13px' },
            { value: '15px', label: '15px' },
            { value: '18px', label: '18px' },
            { value: '22px', label: '22px' },
          ]}
        />

        <span className="crm-rte-sep" />

        <Tooltip title="Жирный (Ctrl+B)">
          <button type="button" className="crm-rte-btn" onClick={() => exec('bold')}>
            <BoldOutlined />
          </button>
        </Tooltip>
        <Tooltip title="Курсив (Ctrl+I)">
          <button type="button" className="crm-rte-btn" onClick={() => exec('italic')}>
            <ItalicOutlined />
          </button>
        </Tooltip>
        <Tooltip title="Подчёркнутый (Ctrl+U)">
          <button type="button" className="crm-rte-btn" onClick={() => exec('underline')}>
            <UnderlineOutlined />
          </button>
        </Tooltip>
        <Tooltip title="Вставить ссылку">
          <button
            type="button"
            className="crm-rte-btn"
            onClick={() => {
              const url = window.prompt('Введите URL ссылки:', 'https://');
              if (url && url !== 'https://') exec('createLink', url);
            }}
          >
            <LinkOutlined />
          </button>
        </Tooltip>

        <Dropdown
          trigger={['click']}
          popupRender={() => (
            <div className="crm-rte-emoji-grid" onMouseDown={(e) => e.preventDefault()}>
              {REALTY_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className="crm-rte-emoji-item"
                  onClick={() => insertTextAtCursor(em)}
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        >
          <button type="button" className="crm-rte-btn" title="Эмодзи">
            <SmileOutlined style={{ color: '#faad14' }} />
          </button>
        </Dropdown>

        <Dropdown
          trigger={['click']}
          popupRender={() => (
            <div className="crm-rte-color-row" onMouseDown={(e) => e.preventDefault()}>
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="crm-rte-color-swatch"
                  style={{ background: c }}
                  onClick={() => exec('foreColor', c)}
                />
              ))}
            </div>
          )}
        >
          <button type="button" className="crm-rte-btn" title="Цвет текста">
            <FontColorsOutlined />
          </button>
        </Dropdown>

        <Tooltip title="Очистить форматирование">
          <button type="button" className="crm-rte-btn" onClick={() => exec('removeFormat')}>
            <BgColorsOutlined />
          </button>
        </Tooltip>

        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              {
                key: 'upper',
                label: 'ВЕРХНИЙ РЕГИСТР',
                onClick: () => transformSelectionCase('upper'),
              },
              {
                key: 'lower',
                label: 'нижний регистр',
                onClick: () => transformSelectionCase('lower'),
              },
            ],
          }}
        >
          <button type="button" className="crm-rte-btn" style={{ fontWeight: 600 }}>
            Aa
          </button>
        </Dropdown>

        <span className="crm-rte-sep" />

        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              {
                key: 'ul',
                icon: <UnorderedListOutlined />,
                label: 'Маркированный список',
                onClick: () => exec('insertUnorderedList'),
              },
              {
                key: 'hr',
                label: 'Горизонтальная линия',
                onClick: () => exec('insertHorizontalRule'),
              },
            ],
          }}
        >
          <button type="button" className="crm-rte-btn crm-rte-btn-wide">
            <PlusOutlined /> Insert
          </button>
        </Dropdown>

        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              {
                key: 'left',
                icon: <AlignLeftOutlined />,
                label: 'Left Align',
                onClick: () => exec('justifyLeft'),
              },
              {
                key: 'center',
                icon: <AlignCenterOutlined />,
                label: 'Center Align',
                onClick: () => exec('justifyCenter'),
              },
              {
                key: 'right',
                icon: <AlignRightOutlined />,
                label: 'Right Align',
                onClick: () => exec('justifyRight'),
              },
            ],
          }}
        >
          <button type="button" className="crm-rte-btn crm-rte-btn-wide">
            <AlignLeftOutlined /> Left
          </button>
        </Dropdown>
      </div>

      <div
        ref={editorRef}
        className="crm-rte-body"
        contentEditable
        suppressContentEditableWarning
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          emitChange();
        }}
        onInput={emitChange}
      />
    </div>
  );
}
