import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Download, Undo2, Trash2 } from 'lucide-react';
import { EQ_TARGETS } from '../data/lessons.ts';
import type {
  Lab10State,
  Lab11State,
  Lab12State,
  Lab13State,
  Lab14State,
  Lab15State,
  Lab16State,
  LessonId,
  PaintShape,
  StudentWorkspaceState,
} from '../types.ts';
import { MathDisplay } from './MathDisplay.tsx';

interface InteractiveLabsProps {
  lessonId: LessonId;
  state: StudentWorkspaceState;
  onUpdate: <K extends 'lab10' | 'lab11' | 'lab12' | 'lab13' | 'lab14' | 'lab15' | 'lab16'>(
    key: K,
    next: StudentWorkspaceState[K]
  ) => void;
}

function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function InteractiveLabs({ lessonId, state, onUpdate }: InteractiveLabsProps) {
  if (lessonId === 'L10') {
    return <Lab10Flowchart data={state.lab10} onChange={(next) => onUpdate('lab10', next)} />;
  }
  if (lessonId === 'L11') {
    return <Lab11Trace data={state.lab11} onChange={(next) => onUpdate('lab11', next)} />;
  }
  if (lessonId === 'L12') {
    return <Lab12Brochure data={state.lab12} onChange={(next) => onUpdate('lab12', next)} />;
  }
  if (lessonId === 'L13') {
    return <Lab13Styles data={state.lab13} onChange={(next) => onUpdate('lab13', next)} />;
  }
  if (lessonId === 'L14') {
    return <Lab14Designer data={state.lab14} onChange={(next) => onUpdate('lab14', next)} />;
  }
  if (lessonId === 'L15') {
    return <Lab15Equation data={state.lab15} onChange={(next) => onUpdate('lab15', next)} />;
  }
  return <Lab16Paint data={state.lab16} onChange={(next) => onUpdate('lab16', next)} />;
}

/* ---------- LAB 10: BRANCHING ALGORITHM FLOWCHART ---------- */
function Lab10Flowchart({
  data,
  onChange,
}: {
  data: Lab10State;
  onChange: (next: Lab10State) => void;
}) {
  const x = Number.isFinite(data.inputVal) ? data.inputVal : 0;
  let condText = '';
  let yesText = '';
  let noText = '';
  let isYes = false;
  let extraDesc = '';

  if (data.scenario === 'sign') {
    condText = 'X >= 0 уу?';
    isYes = x >= 0;
    yesText = x === 0 ? 'Тэг (0)' : 'Эерэг тоо';
    noText = 'Сөрөг тоо';
    extraDesc = `Хэрэв X = ${x} бол ${x} >= 0 нь ${isYes ? 'ҮНЭН (Тийм)' : 'ХУДАЛ (Үгүй)'}.`;
  } else if (data.scenario === 'parity') {
    condText = 'N % 2 == 0 уу?';
    isYes = Math.abs(x % 2) === 0;
    yesText = 'Тэгш тоо';
    noText = 'Сондгой тоо';
    extraDesc = `${x}-ийг 2-т хуваахад үлдэгдэл ${Math.abs(x % 2)} тул ${isYes ? 'Тэгш' : 'Сондгой'}.`;
  } else if (data.scenario === 'score') {
    condText = 'Оноо >= 60 уу?';
    isYes = x >= 60;
    yesText = 'Тэнцсэн';
    noText = 'Дахин бэлдэх';
    extraDesc = `Оноо ${x} >= 60 нөхцөл ${isYes ? 'биеллээ' : 'биелсэнгүй'}.`;
  } else {
    condText = 'T < 0°C эсэх?';
    isYes = x < 0;
    yesText = 'Хүйтэн (Дулаан хувцасла)';
    noText = x >= 20 ? 'Дулаан (+20°C их)' : 'Сэрүүхэн (0..19°C)';
    extraDesc = 'Давхар салаалалт: Эхлээд T < 0 шалгана; үгүй бол T >= 20 эсэхийг дахин шалгана.';
  }

  const activeStep = data.step;
  const fillStart = activeStep === 0 ? '#ffcc00' : '#ffffff';
  const fillCond = activeStep === 1 ? '#ffcc00' : '#ffffff';
  const fillYes = activeStep === 2 && isYes ? '#dcfce7' : '#ffffff';
  const fillNo = activeStep === 2 && !isYes ? '#ffcc00' : '#ffffff';
  const fillEnd = activeStep === 3 ? '#ffcc00' : '#ffffff';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3 pb-4 border-b-2 border-[var(--outline)]">
        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Бодлого сонгох</span>
          <select
            value={data.scenario}
            onChange={(e) => {
              const sc = e.target.value as Lab10State['scenario'];
              const defaultVal = sc === 'sign' ? -5 : sc === 'parity' ? 14 : sc === 'score' ? 60 : 5;
              onChange({ ...data, scenario: sc, inputVal: defaultVal, step: 0 });
            }}
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-medium min-h-[40px]"
          >
            <option value="sign">1. Тоо эерэг эсвэл сөрөг</option>
            <option value="parity">2. Тэгш эсвэл сондгой</option>
            <option value="score">3. Шалгалтын оноо (60+)</option>
            <option value="temp">4. Агаарын температур (Давхар)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Оролтын утга</span>
          <input
            type="number"
            value={x}
            onChange={(e) =>
              onChange({ ...data, inputVal: Number(e.target.value), step: 0 })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-mono-num w-28 min-h-[40px]"
          />
        </label>

        <button
          type="button"
          onClick={() => onChange({ ...data, step: (data.step + 1) % 4 })}
          className="bauhaus-btn px-4 py-2 text-sm bg-[var(--accent-yellow)] text-[var(--ink)] min-h-[40px]"
        >
          Алхам ажиллуулах ({activeStep + 1}/4)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-5 items-start">
        <div className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-4">
          <svg
            viewBox="0 0 360 305"
            className="w-full h-auto max-h-[310px]"
            role="img"
            aria-label="Салаалсан алгоритмын блок схем"
          >
            <rect x="112" y="8" width="136" height="32" rx="16" fill={fillStart} stroke="#1a1a1a" strokeWidth="2.5" />
            <text x="180" y="28" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1a1a1a">
              ЭХЛЭЛ · Утга = {x}
            </text>
            <line x1="180" y1="40" x2="180" y2="62" stroke="#1a1a1a" strokeWidth="2" />

            <polygon points="180,62 272,104 180,146 88,104" fill={fillCond} stroke="#1a1a1a" strokeWidth="2.5" />
            <text x="180" y="108" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1a1a1a">
              {condText}
            </text>

            <polyline
              points="88,104 56,104 56,170"
              fill="none"
              stroke={isYes && activeStep >= 2 ? '#0055ff' : '#1a1a1a'}
              strokeWidth={isYes && activeStep >= 2 ? 3.5 : 2}
            />
            <text x="44" y="96" fontSize="11" fontWeight="700" fill="#1a1a1a">
              Тийм
            </text>
            <rect x="6" y="170" width="142" height="44" fill={fillYes} stroke="#1a1a1a" strokeWidth="2.5" />
            <text x="77" y="196" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1a1a1a">
              {yesText}
            </text>

            <polyline
              points="272,104 304,104 304,170"
              fill="none"
              stroke={!isYes && activeStep >= 2 ? '#0055ff' : '#1a1a1a'}
              strokeWidth={!isYes && activeStep >= 2 ? 3.5 : 2}
            />
            <text x="276" y="96" fontSize="11" fontWeight="700" fill="#1a1a1a">
              Үгүй
            </text>
            <rect x="210" y="170" width="144" height="44" fill={fillNo} stroke="#1a1a1a" strokeWidth="2.5" />
            <text x="282" y="196" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1a1a1a">
              {noText}
            </text>

            <polyline points="77,214 77,244 180,244 180,262" fill="none" stroke="#1a1a1a" strokeWidth="2" />
            <polyline points="282,214 282,244 180,244" fill="none" stroke="#1a1a1a" strokeWidth="2" />
            <rect x="118" y="262" width="124" height="32" rx="16" fill={fillEnd} stroke="#1a1a1a" strokeWidth="2.5" />
            <text x="180" y="282" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1a1a1a">
              ТӨГСГӨЛ
            </text>
          </svg>
        </div>

        <div className="flex flex-col gap-4">
          <div
            className="p-4 border-2 border-[var(--outline)] text-sm"
            style={{
              backgroundColor: isYes ? 'var(--positive-bg)' : 'var(--surface-low)',
            }}
          >
            <div className="text-xs font-bold text-[var(--ink-muted)] mb-1">
              Гүйцэтгэлийн мөрдөлт
            </div>
            <div className="font-bold text-[var(--ink)]">{extraDesc}</div>
            <div className="mt-2">
              Эцсийн гаралт: <strong>{isYes ? yesText : noText}</strong>
            </div>
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-bold">
            <span>Миний салаалсан бодлого (IV түвшин ба тэмдэглэл)</span>
            <textarea
              value={data.customRule}
              onChange={(e) => onChange({ ...data, customRule: e.target.value })}
              rows={4}
              placeholder="Жишээ: Хэрэв гэрлэн дохио Ногоон бол Зам хөндлөн гар, үгүй бол Хүлээ..."
              className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3 text-sm font-normal resize-y"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

/* ---------- LAB 11: TRACE TABLE & PROBLEM SOLVER ---------- */
function Lab11Trace({
  data,
  onChange,
}: {
  data: Lab11State;
  onChange: (next: Lab11State) => void;
}) {
  let traceRows: [string, string, string][] = [];
  let summaryText = '';

  if (data.scenario === 'rect') {
    const area = data.a * data.b;
    const perim = 2 * (data.a + data.b);
    traceRows = [
      ['1', `Оролт: a = ${data.a}, b = ${data.b}`, `${data.a}, ${data.b}`],
      ['2', 'Талбай: S = a * b', `${area}`],
      ['3', 'Периметр: P = 2 * (a + b)', `${perim}`],
      ['4', 'Гаралт хэвлэх', `S=${area}, P=${perim}`],
    ];
    summaryText = `Талбай S = ${area} · Периметр P = ${perim}`;
  } else if (data.scenario === 'pyth') {
    const cSq = data.a * data.a + data.b * data.b;
    const c = Math.sqrt(cSq).toFixed(2);
    traceRows = [
      ['1', `Оролт: a = ${data.a}, b = ${data.b}`, `${data.a}, ${data.b}`],
      ['2', 'Квадратуудын нийлбэр: a² + b²', `${cSq}`],
      ['3', `Язгуур: c = √(${cSq})`, c],
    ];
    summaryText = `Гипотенуз c = ${c}`;
  } else if (data.scenario === 'chairs') {
    const sum = data.chairs.reduce((acc, v) => acc + v, 0);
    const avg = (sum / 10).toFixed(1);
    const maxC = Math.max(...data.chairs);
    const minC = Math.min(...data.chairs);
    traceRows = [
      ['1', '10 өдрийн өгөгдөл унших', data.chairs.join(', ')],
      ['2', 'Нийлбэр (SUM) олох', `${sum} сандал`],
      ['3', 'Дундаж (AVERAGE = SUM / 10)', `${avg} сандал/өдөр`],
      ['4', 'Хамгийн их / бага өдөр', `Их: ${maxC}, Бага: ${minC}`],
    ];
    summaryText = `Нийт: ${sum} сандал · Өдрийн дундаж: ${avg}`;
  } else {
    const total = data.price * data.qty;
    const hasDisc = total > 50000;
    const disc = hasDisc ? Math.round(total * 0.1) : 0;
    const pay = total - disc;
    traceRows = [
      ['1', 'Нийт үнэ: T = Үнэ * Тоо', `${total.toLocaleString()}₮`],
      ['2', 'Нөхцөл: T > 50,000 эсэх?', hasDisc ? 'Тийм (10% хямдарна)' : 'Үгүй (хямдралгүй)'],
      ['3', 'Хасагдах дүн', `${disc.toLocaleString()}₮`],
      ['4', 'Төлөх эцсийн дүн', `${pay.toLocaleString()}₮`],
    ];
    summaryText = `Төлөх дүн: ${pay.toLocaleString()}₮`;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3 pb-4 border-b-2 border-[var(--outline)]">
        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Алгоритм бодлого</span>
          <select
            value={data.scenario}
            onChange={(e) =>
              onChange({ ...data, scenario: e.target.value as Lab11State['scenario'] })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="rect">1. Тэгш өнцөгт (Талбай, Периметр)</option>
            <option value="pyth">2. Пифагорын теорем</option>
            <option value="chairs">3. 10 хоногийн сандал үйлдвэрлэл</option>
            <option value="discount">4. Худалдан авалтын хөнгөлөлт (50,000₮+)</option>
          </select>
        </label>

        {(data.scenario === 'rect' || data.scenario === 'pyth') && (
          <>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>{data.scenario === 'rect' ? 'Урт (a)' : 'Катет (a)'}</span>
              <input
                type="number"
                value={data.a}
                onChange={(e) => onChange({ ...data, a: Number(e.target.value) })}
                className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-mono-num w-24 min-h-[40px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>{data.scenario === 'rect' ? 'Өргөн (b)' : 'Катет (b)'}</span>
              <input
                type="number"
                value={data.b}
                onChange={(e) => onChange({ ...data, b: Number(e.target.value) })}
                className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-mono-num w-24 min-h-[40px]"
              />
            </label>
          </>
        )}

        {data.scenario === 'discount' && (
          <>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Нэгж үнэ (₮)</span>
              <input
                type="number"
                value={data.price}
                onChange={(e) => onChange({ ...data, price: Number(e.target.value) })}
                className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-mono-num w-32 min-h-[40px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Тоо хэмжээ</span>
              <input
                type="number"
                value={data.qty}
                onChange={(e) => onChange({ ...data, qty: Number(e.target.value) })}
                className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-mono-num w-24 min-h-[40px]"
              />
            </label>
          </>
        )}
      </div>

      {data.scenario === 'chairs' && (
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {data.chairs.map((val, idx) => (
            <label key={idx} className="flex flex-col gap-1 text-xs font-semibold">
              <span className="text-[var(--ink-muted)]">Ө{idx + 1}</span>
              <input
                type="number"
                min={0}
                value={val}
                onChange={(e) => {
                  const next = data.chairs.slice();
                  next[idx] = Math.max(0, Number(e.target.value));
                  onChange({ ...data, chairs: next });
                }}
                className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-2 py-1.5 text-sm font-mono-num w-full"
              />
            </label>
          ))}
        </div>
      )}

      <div className="px-4 py-3 border-2 border-[var(--outline)] bg-[var(--accent-yellow)] font-bold text-sm">
        {summaryText}
      </div>

      <div className="overflow-x-auto">
        <div className="text-xs font-bold text-[var(--ink-muted)] mb-2">
          Алгоритмын утгын хүснэгт (Trace Table)
        </div>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[var(--surface-high)] border-b-2 border-[var(--outline)]">
              <th className="text-left px-3 py-2 font-bold">Алхам</th>
              <th className="text-left px-3 py-2 font-bold">Үйлдлийн дараалал</th>
              <th className="text-right px-3 py-2 font-bold">Хувьсагчийн утга</th>
            </tr>
          </thead>
          <tbody>
            {traceRows.map((row) => (
              <tr key={row[0]} className="border-b border-[var(--outline-soft)]">
                <td className="px-3 py-2 font-mono-num">{row[0]}</td>
                <td className="px-3 py-2">{row[1]}</td>
                <td className="px-3 py-2 text-right font-mono-num font-semibold">{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- LAB 12: 3-COLUMN BROCHURE BUILDER ---------- */
function Lab12Brochure({
  data,
  onChange,
}: {
  data: Lab12State;
  onChange: (next: Lab12State) => void;
}) {
  const isOuter = data.side === 'outer';
  const panelDefs: { key: keyof Lab12State['panels']; label: string }[] = isOuter
    ? [
        { key: 'p5', label: '5 · Зүүн (Дотор эвхээс)' },
        { key: 'p6', label: '6 · Гол (Ар тал)' },
        { key: 'p1', label: '1 · Баруун (Нүүр хуудас)' },
      ]
    : [
        { key: 'p2', label: '2 · Дотор зүүн' },
        { key: 'p3', label: '3 · Дотор гол' },
        { key: 'p4', label: '4 · Дотор баруун' },
      ];

  const visiblePanels = panelDefs.slice(0, data.cols);

  const exportTxt = () => {
    const p = data.panels;
    const text = [
      `НУГАЛМАЛ ТАНИЛЦУУЛГЫН ЭХ (Чиглэл: ${data.orientation}, Багана: ${data.cols})`,
      `--- ГАДНА ТАЛ (5 - 6 - 1) ---`,
      `[5. Дотор эвхээс]\n${p.p5}`,
      `[6. Ар тал]\n${p.p6}`,
      `[1. Нүүр хуудас]\n${p.p1}`,
      `--- ДОТОР ТАЛ (2 - 3 - 4) ---`,
      `[2. Дотор зүүн]\n${p.p2}`,
      `[3. Дотор гол]\n${p.p3}`,
      `[4. Дотор баруун]\n${p.p4}`,
    ].join('\n\n');
    downloadTextFile(text, 'nugalmal_taniltsuulga.txt');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 pb-4 border-b-2 border-[var(--outline)]">
        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Харагдах тал</span>
          <select
            value={data.side}
            onChange={(e) =>
              onChange({ ...data, side: e.target.value as 'outer' | 'inner' })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="outer">Гадна тал (5 - 6 - 1)</option>
            <option value="inner">Дотор тал (2 - 3 - 4)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Цаасны чиглэл</span>
          <select
            value={data.orientation}
            onChange={(e) =>
              onChange({
                ...data,
                orientation: e.target.value as 'landscape' | 'portrait',
              })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="landscape">Хэвтээ (Landscape)</option>
            <option value="portrait">Босоо (Portrait)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Баганын тоо</span>
          <select
            value={data.cols}
            onChange={(e) =>
              onChange({ ...data, cols: Number(e.target.value) as 1 | 2 | 3 })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value={3}>3 багана</option>
            <option value={2}>2 багана</option>
            <option value={1}>1 багана</option>
          </select>
        </label>

        <button
          type="button"
          onClick={exportTxt}
          className="bauhaus-btn px-3.5 py-2 text-sm bg-[var(--accent-yellow)] text-[var(--ink)] min-h-[40px]"
        >
          <Download className="w-4 h-4" />
          <span>Эхийг татах (.txt)</span>
        </button>
      </div>

      <p className="text-xs text-[var(--ink-muted)] m-0">
        Тохиргоо:{' '}
        <strong className="text-[var(--ink)]">
          {data.orientation === 'landscape' ? 'Хэвтээ цаас (зөв)' : 'Босоо цаас (шалгаарай)'}
        </strong>{' '}
        · {data.cols} багана · Тасархай шугам нь нугалах зааг.
      </p>

      <div
        className={`grid gap-3 border-2 border-[var(--outline)] bg-[var(--surface-low)] p-4 ${
          data.cols === 3
            ? 'grid-cols-1 md:grid-cols-3'
            : data.cols === 2
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1'
        } ${data.orientation === 'portrait' ? 'max-w-md' : 'w-full'}`}
      >
        {visiblePanels.map((pd) => (
          <div
            key={pd.key}
            className="border-2 border-dashed border-[var(--outline)] bg-white p-3 flex flex-col gap-2"
          >
            <div className="text-xs font-bold text-[var(--ink)]">{pd.label}</div>
            <textarea
              value={data.panels[pd.key]}
              onChange={(e) =>
                onChange({
                  ...data,
                  panels: { ...data.panels, [pd.key]: e.target.value },
                })
              }
              rows={7}
              className="border border-[var(--outline-soft)] bg-[var(--surface-low)] p-2 text-xs leading-relaxed resize-y"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- LAB 13: WORD STYLES & TEMPLATES ---------- */
function Lab13Styles({
  data,
  onChange,
}: {
  data: Lab13State;
  onChange: (next: Lab13State) => void;
}) {
  const presetColor =
    data.preset === 'academic'
      ? '#0055ff'
      : data.preset === 'bold'
        ? '#1a1a1a'
        : '#15803d';

  const saveTemplate = () => {
    const ext = data.saveType === 'dotx' ? '.dotx' : '.docx';
    const entry = `${data.fileName.trim() || 'zagvar'}${ext}`;
    if (!data.savedTemplates.includes(entry)) {
      onChange({ ...data, savedTemplates: [...data.savedTemplates, entry] });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3 pb-4 border-b-2 border-[var(--outline)]">
        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Change Style багц</span>
          <select
            value={data.preset}
            onChange={(e) =>
              onChange({ ...data, preset: e.target.value as Lab13State['preset'] })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="academic">Академик цэнхэр</option>
            <option value="bold">Сонгодог хар</option>
            <option value="green">Экологийн ногоон</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Мөрийн зай</span>
          <select
            value={data.spacing}
            onChange={(e) =>
              onChange({ ...data, spacing: e.target.value as '1.15' | '1.5' })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="1.15">1.15 (Нягт)</option>
            <option value="1.5">1.5 (Уншигдахуйц)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Файлын нэр</span>
          <input
            type="text"
            value={data.fileName}
            onChange={(e) => onChange({ ...data, fileName: e.target.value })}
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm w-40 min-h-[40px]"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Save as type</span>
          <select
            value={data.saveType}
            onChange={(e) =>
              onChange({ ...data, saveType: e.target.value as 'dotx' | 'docx' })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="dotx">Word Template (.dotx)</option>
            <option value="docx">Word Document (.docx)</option>
          </select>
        </label>

        <button
          type="button"
          onClick={saveTemplate}
          className="bauhaus-btn px-3.5 py-2 text-sm bg-[var(--accent-yellow)] text-[var(--ink)] min-h-[40px]"
        >
          Загвар хадгалах
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2.5">
          <div className="text-xs font-bold text-[var(--ink-muted)]">
            Догол мөр бүрт Style оноох
          </div>
          {data.blocks.map((blk, idx) => (
            <div
              key={idx}
              className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">Мөр {idx + 1}</span>
                <select
                  value={blk.style}
                  onChange={(e) => {
                    const nextBlocks = data.blocks.slice();
                    nextBlocks[idx] = {
                      ...blk,
                      style: e.target.value as Lab13State['blocks'][number]['style'],
                    };
                    onChange({ ...data, blocks: nextBlocks });
                  }}
                  className="border-2 border-[var(--outline)] bg-white px-2 py-1 text-xs font-bold"
                >
                  <option value="h1">Heading 1</option>
                  <option value="h2">Heading 2</option>
                  <option value="normal">Normal</option>
                  <option value="quote">Quote (Ишлэл)</option>
                </select>
              </div>
              <input
                type="text"
                value={blk.text}
                onChange={(e) => {
                  const nextBlocks = data.blocks.slice();
                  nextBlocks[idx] = { ...blk, text: e.target.value };
                  onChange({ ...data, blocks: nextBlocks });
                }}
                className="border border-[var(--outline-soft)] bg-white px-2.5 py-1.5 text-sm"
              />
            </div>
          ))}
        </div>

        <div
          className="border-2 border-[var(--outline)] bg-white p-5 flex flex-col gap-3 min-h-[280px]"
          style={{ lineHeight: data.spacing === '1.5' ? 1.65 : 1.25 }}
        >
          <div className="text-xs font-bold text-[var(--ink-muted)]">
            Баримтын урьдчилан харалт
          </div>
          {data.blocks.map((blk, idx) => {
            if (blk.style === 'h1') {
              return (
                <div
                  key={idx}
                  className="text-xl font-extrabold pb-1.5 border-b-2"
                  style={{ color: presetColor, borderColor: presetColor }}
                >
                  {blk.text}
                </div>
              );
            }
            if (blk.style === 'h2') {
              return (
                <div
                  key={idx}
                  className="text-base font-bold mt-1"
                  style={{ color: presetColor }}
                >
                  {blk.text}
                </div>
              );
            }
            if (blk.style === 'quote') {
              return (
                <div
                  key={idx}
                  className="italic text-sm px-3 py-2 bg-[var(--surface-low)] border border-[var(--outline-soft)]"
                  style={{ color: presetColor }}
                >
                  “{blk.text}”
                </div>
              );
            }
            return (
              <p key={idx} className="text-sm text-[var(--ink)] m-0">
                {blk.text}
              </p>
            );
          })}

          {data.savedTemplates.length > 0 && (
            <div className="mt-auto pt-3 border-t border-[var(--outline-soft)] text-xs bg-[var(--positive-bg)] px-3 py-2 font-semibold">
              Хадгалсан файлууд: {data.savedTemplates.join(', ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- LAB 14: COVER PAGE, WATERMARK, BORDER, SMARTART ---------- */
function Lab14Designer({
  data,
  onChange,
}: {
  data: Lab14State;
  onChange: (next: Lab14State) => void;
}) {
  const bgColor =
    data.pageBg === 'cream'
      ? '#f5f0e8'
      : data.pageBg === 'blue'
        ? '#eff6ff'
        : '#ffffff';
  const borderCss =
    data.borderStyle === 'none'
      ? '1px solid #d0cbc3'
      : data.borderStyle === 'double'
        ? '6px double #1a1a1a'
        : '3px solid #1a1a1a';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-3 pb-4 border-b-2 border-[var(--outline)]">
        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Cover Page загвар</span>
          <select
            value={data.coverStyle}
            onChange={(e) =>
              onChange({ ...data, coverStyle: e.target.value as 'band' | 'frame' })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="band">Орчин үеийн тууз</option>
            <option value="frame">Сонгодог хүрээ</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Page Border</span>
          <select
            value={data.borderStyle}
            onChange={(e) =>
              onChange({
                ...data,
                borderStyle: e.target.value as Lab14State['borderStyle'],
              })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="double">Давхар хүрээ</option>
            <option value="solid">Энгийн шулуун</option>
            <option value="none">Хүрээгүй</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Page Color</span>
          <select
            value={data.pageBg}
            onChange={(e) =>
              onChange({
                ...data,
                pageBg: e.target.value as Lab14State['pageBg'],
              })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            <option value="paper">Цагаан</option>
            <option value="cream">Цайвар шаргал</option>
            <option value="blue">Зөөлөн цэнхэр</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => onChange({ ...data, showSmartArt: !data.showSmartArt })}
          className={`bauhaus-btn px-3 py-2 text-sm min-h-[40px] ${
            data.showSmartArt
              ? 'bg-[var(--accent-yellow)] text-[var(--ink)]'
              : 'bg-white text-[var(--ink)]'
          }`}
        >
          SmartArt: {data.showSmartArt ? 'Харагдах' : 'Нуусан'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.35fr] gap-5">
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Баримтын гарчиг (Cover Title)</span>
            <input
              type="text"
              value={data.title}
              onChange={(e) => onChange({ ...data, title: e.target.value })}
              className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Зохиогч / Анги</span>
            <input
              type="text"
              value={data.author}
              onChange={(e) => onChange({ ...data, author: e.target.value })}
              className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>Watermark (Усан тэмдэг)</span>
            <input
              type="text"
              value={data.watermark}
              onChange={(e) => onChange({ ...data, watermark: e.target.value })}
              className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="flex items-center gap-2.5 border-2 border-[var(--outline)] bg-white p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={data.wmSemi}
              onChange={() => onChange({ ...data, wmSemi: !data.wmSemi })}
              className="w-4 h-4 accent-[#0055ff]"
            />
            <span className="text-sm font-medium">
              Хагас тунгалаг (Semitransparent) болгох
            </span>
          </label>
        </div>

        <div
          className="relative overflow-hidden p-6 min-h-[290px] flex flex-col gap-3"
          style={{ backgroundColor: bgColor, border: borderCss }}
        >
          {data.watermark && (
            <div
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center text-3xl font-extrabold -rotate-24 text-center px-4"
              style={{
                color: '#737373',
                opacity: data.wmSemi ? 0.25 : 0.72,
              }}
              aria-hidden="true"
            >
              {data.watermark}
            </div>
          )}

          {data.coverStyle === 'band' ? (
            <div className="relative bg-[var(--accent-blue)] text-white p-4 border-2 border-[var(--outline)]">
              <div className="text-xs font-semibold opacity-90">
                Хавтасны хуудас · Cover Page
              </div>
              <div className="text-xl font-extrabold mt-1">{data.title}</div>
            </div>
          ) : (
            <div className="relative border-b-4 border-[var(--ink)] pb-3">
              <div className="text-xs font-semibold text-[var(--ink-muted)]">
                Хавтасны хуудас
              </div>
              <div className="text-xl font-extrabold mt-1">{data.title}</div>
            </div>
          )}

          <div className="relative text-sm font-semibold">
            Зохиогч: {data.author}
          </div>

          {data.showSmartArt && (
            <div className="relative mt-auto border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3">
              <div className="text-xs font-bold mb-2">
                SmartArt: Агаарын бохирдлыг бууруулах арга зам
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="bg-[var(--accent-yellow)] p-2 border border-[var(--outline)]">
                  Гэр хорооллыг дахин төлөвлөх
                </div>
                <div className="bg-white p-2 border border-[var(--outline)]">
                  Хууль эрх зүйн зохицуулалт
                </div>
                <div className="bg-white p-2 border border-[var(--outline)]">
                  Нарны эрчим хүч ашиглах
                </div>
                <div className="bg-[var(--positive-bg)] p-2 border border-[var(--outline)]">
                  Утаагүй зуух хэрэглэх
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- LAB 15: EQUATION COMPOSER (BUNDLED KATEX) ---------- */
function Lab15Equation({
  data,
  onChange,
}: {
  data: Lab15State;
  onChange: (next: Lab15State) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const target = EQ_TARGETS[data.targetIdx] || EQ_TARGETS[0];

  const snippets = [
    { label: 'Бутархай a/b', code: '\\frac{a}{b}' },
    { label: 'Зэрэг x²', code: '^{2}' },
    { label: 'Индекс xᵢ', code: '_{i}' },
    { label: 'Язгуур √', code: '\\sqrt{}' },
    { label: 'Нийлбэр Σ', code: '\\sum_{i=1}^{n}' },
    { label: '±', code: '\\pm ' },
    { label: 'π', code: '\\pi ' },
    { label: 'x̄', code: '\\bar{x}' },
  ];

  const insertSnippet = (code: string) => {
    const inp = inputRef.current;
    const start = inp?.selectionStart ?? data.latex.length;
    const end = inp?.selectionEnd ?? data.latex.length;
    const next = data.latex.slice(0, start) + code + data.latex.slice(end);
    onChange({ ...data, latex: next });
    window.requestAnimationFrame(() => inp?.focus());
  };

  const isMatch =
    data.latex.replace(/\s+/g, '') === target.latex.replace(/\s+/g, '');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 pb-4 border-b-2 border-[var(--outline)]">
        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Зорилтот даалгавар сонгох</span>
          <select
            value={data.targetIdx}
            onChange={(e) =>
              onChange({ ...data, targetIdx: Number(e.target.value) })
            }
            className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2 text-sm min-h-[40px]"
          >
            {EQ_TARGETS.map((t, i) => (
              <option key={t.tier} value={i}>
                {t.tier}: {t.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2 px-3 py-1.5 border-2 border-[var(--outline)] bg-[var(--surface-low)] min-h-[40px]">
          <span className="text-xs font-bold">Зорилт:</span>
          <MathDisplay latex={target.latex} />
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...data, latex: target.latex })}
          className="bauhaus-btn px-3 py-2 text-xs bg-white text-[var(--ink)] min-h-[40px]"
        >
          Жишээ ачаалах
        </button>
      </div>

      <div>
        <div className="text-xs font-bold text-[var(--ink-muted)] mb-2">
          Equation бүтцийн товчлуурууд
        </div>
        <div className="flex flex-wrap gap-2">
          {snippets.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => insertSnippet(s.code)}
              className="bauhaus-btn px-3 py-1.5 text-xs bg-white text-[var(--ink)]"
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...data, latex: '' })}
            className="bauhaus-btn px-3 py-1.5 text-xs bg-[var(--surface-high)] text-[var(--ink)]"
          >
            Цэвэрлэх
          </button>
        </div>
      </div>

      <label className="flex flex-col gap-1 text-xs font-bold">
        <span>Томьёоны код (Equation Input)</span>
        <input
          ref={inputRef}
          type="text"
          value={data.latex}
          onChange={(e) => onChange({ ...data, latex: e.target.value })}
          className="border-2 border-[var(--outline)] bg-[var(--surface-low)] px-3 py-2.5 text-sm font-mono"
        />
      </label>

      <div className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-6 min-h-[115px] flex items-center justify-center text-2xl overflow-x-auto">
        <MathDisplay latex={data.latex} displayMode />
      </div>

      <div
        className="p-3.5 border-2 border-[var(--outline)] text-sm font-semibold"
        style={{
          backgroundColor: isMatch ? 'var(--positive-bg)' : 'var(--surface-low)',
        }}
      >
        {isMatch
          ? `Амжилттай! Таны угсарсан томьёо "${target.label}" зорилттой 100% таарлаа.`
          : 'Зорилтот томьёотой тулгаж шалгана уу (товчлуурууд эсвэл гараар засвар хийж болно).'}
      </div>
    </div>
  );
}

/* ---------- LAB 16: GEOMETRIC PAINT STUDIO ---------- */
const PAINT_PALETTE: Record<string, { hex: string; label: string }> = {
  ink: { hex: '#1a1a1a', label: 'Хар' },
  blue: { hex: '#0055ff', label: 'Цэнхэр' },
  red: { hex: '#e63b2e', label: 'Улаан' },
  yellow: { hex: '#ffcc00', label: 'Шар' },
  green: { hex: '#15803d', label: 'Ногоон' },
  brown: { hex: '#8b4513', label: 'Хүрэн' },
  sky: { hex: '#bae6fd', label: 'Тэнгэрийн цэнхэр' },
  paper: { hex: '#ffffff', label: 'Цагаан' },
};

function drawShape(ctx: CanvasRenderingContext2D, s: PaintShape) {
  const isEraser = s.tool === 'eraser';
  const col = isEraser ? '#ffffff' : PAINT_PALETTE[s.colorKey]?.hex || '#1a1a1a';
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = s.tool === 'brush' ? 5 : 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (s.tool === 'rect' && s.x1 !== undefined && s.y1 !== undefined && s.x2 !== undefined && s.y2 !== undefined) {
    const rx = Math.min(s.x1, s.x2);
    const ry = Math.min(s.y1, s.y2);
    const rw = Math.abs(s.x2 - s.x1);
    const rh = Math.abs(s.y2 - s.y1);
    if (s.fill) {
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#1a1a1a';
      ctx.strokeRect(rx, ry, rw, rh);
    } else {
      ctx.strokeRect(rx, ry, rw, rh);
    }
  } else if (s.tool === 'tri' && s.x1 !== undefined && s.y1 !== undefined && s.x2 !== undefined && s.y2 !== undefined) {
    const minX = Math.min(s.x1, s.x2);
    const maxX = Math.max(s.x1, s.x2);
    const baseY = Math.max(s.y1, s.y2);
    const topY = Math.min(s.y1, s.y2);
    const midX = (minX + maxX) / 2;
    ctx.beginPath();
    ctx.moveTo(midX, topY);
    ctx.lineTo(maxX, baseY);
    ctx.lineTo(minX, baseY);
    ctx.closePath();
    if (s.fill) {
      ctx.fill();
      ctx.strokeStyle = '#1a1a1a';
      ctx.stroke();
    } else {
      ctx.stroke();
    }
  } else if (s.tool === 'circle' && s.x1 !== undefined && s.y1 !== undefined && s.x2 !== undefined && s.y2 !== undefined) {
    const cx = (s.x1 + s.x2) / 2;
    const cy = (s.y1 + s.y2) / 2;
    const r = Math.max(4, Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / 2);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    if (s.fill) {
      ctx.fill();
      ctx.strokeStyle = '#1a1a1a';
      ctx.stroke();
    } else {
      ctx.stroke();
    }
  } else if (s.tool === 'line' && s.x1 !== undefined && s.y1 !== undefined && s.x2 !== undefined && s.y2 !== undefined) {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  } else if ((s.tool === 'brush' || s.tool === 'eraser') && s.points && s.points.length > 0) {
    ctx.strokeStyle = isEraser ? '#ffffff' : col;
    ctx.lineWidth = isEraser ? 16 : 4;
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (let i = 1; i < s.points.length; i += 1) {
      ctx.lineTo(s.points[i].x, s.points[i].y);
    }
    ctx.stroke();
  }
}

function Lab16Paint({
  data,
  onChange,
}: {
  data: Lab16State;
  onChange: (next: Lab16State) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });
  const pointsRef = useRef<{ x: number; y: number }[]>([]);
  const [previewShape, setPreviewShape] = useState<PaintShape | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    data.shapes.forEach((s) => drawShape(ctx, s));
    if (previewShape) drawShape(ctx, previewShape);
  }, [data.shapes, previewShape]);

  const getPos = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handleDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPos(e);
    startRef.current = pt;
    pointsRef.current = [pt];
  };

  const handleMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const cur = getPos(e);
    if (data.tool === 'brush' || data.tool === 'eraser') {
      pointsRef.current = [...pointsRef.current, cur];
      setPreviewShape({
        tool: data.tool,
        colorKey: data.colorKey,
        points: pointsRef.current,
      });
    } else {
      setPreviewShape({
        tool: data.tool,
        x1: startRef.current.x,
        y1: startRef.current.y,
        x2: cur.x,
        y2: cur.y,
        colorKey: data.colorKey,
        fill: data.fillShapes,
      });
    }
  };

  const handleUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const cur = getPos(e);
    let shape: PaintShape;
    if (data.tool === 'brush' || data.tool === 'eraser') {
      shape = {
        tool: data.tool,
        colorKey: data.colorKey,
        points: pointsRef.current.slice(),
      };
    } else {
      shape = {
        tool: data.tool,
        x1: Math.round(startRef.current.x),
        y1: Math.round(startRef.current.y),
        x2: Math.round(cur.x),
        y2: Math.round(cur.y),
        colorKey: data.colorKey,
        fill: data.fillShapes,
      };
    }
    setPreviewShape(null);
    onChange({ ...data, shapes: [...data.shapes, shape] });
  };

  const loadPreset = (kind: 'house' | 'ger' | 'car') => {
    let shapes: PaintShape[] = [];
    if (kind === 'house') {
      shapes = [
        { tool: 'circle', x1: 495, y1: 40, x2: 545, y2: 90, colorKey: 'yellow', fill: true },
        { tool: 'rect', x1: 155, y1: 150, x2: 365, y2: 280, colorKey: 'sky', fill: true },
        { tool: 'tri', x1: 135, y1: 150, x2: 385, y2: 65, colorKey: 'red', fill: true },
        { tool: 'rect', x1: 235, y1: 205, x2: 285, y2: 280, colorKey: 'brown', fill: true },
        { tool: 'rect', x1: 175, y1: 175, x2: 215, y2: 212, colorKey: 'yellow', fill: true },
        { tool: 'line', x1: 25, y1: 280, x2: 575, y2: 280, colorKey: 'green', fill: false },
      ];
    } else if (kind === 'car') {
      shapes = [
        { tool: 'rect', x1: 120, y1: 165, x2: 450, y2: 230, colorKey: 'blue', fill: true },
        { tool: 'rect', x1: 190, y1: 105, x2: 370, y2: 165, colorKey: 'sky', fill: true },
        { tool: 'circle', x1: 160, y1: 202, x2: 222, y2: 264, colorKey: 'ink', fill: true },
        { tool: 'circle', x1: 350, y1: 202, x2: 412, y2: 264, colorKey: 'ink', fill: true },
        { tool: 'circle', x1: 432, y1: 175, x2: 450, y2: 194, colorKey: 'yellow', fill: true },
        { tool: 'line', x1: 20, y1: 266, x2: 580, y2: 266, colorKey: 'ink', fill: false },
      ];
    } else {
      shapes = [
        { tool: 'tri', x1: 20, y1: 245, x2: 220, y2: 95, colorKey: 'sky', fill: true },
        { tool: 'tri', x1: 365, y1: 245, x2: 580, y2: 110, colorKey: 'sky', fill: true },
        { tool: 'circle', x1: 485, y1: 36, x2: 530, y2: 81, colorKey: 'yellow', fill: true },
        { tool: 'rect', x1: 205, y1: 185, x2: 390, y2: 265, colorKey: 'paper', fill: true },
        { tool: 'tri', x1: 190, y1: 185, x2: 405, y2: 120, colorKey: 'paper', fill: true },
        { tool: 'rect', x1: 278, y1: 205, x2: 316, y2: 265, colorKey: 'red', fill: true },
        { tool: 'line', x1: 15, y1: 265, x2: 585, y2: 265, colorKey: 'green', fill: false },
      ];
    }
    onChange({ ...data, shapes });
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zurag_16_buteel.png';
    a.click();
  };

  const tools: { id: Lab16State['tool']; label: string }[] = [
    { id: 'rect', label: 'Тэгш өнцөгт' },
    { id: 'tri', label: 'Гурвалжин' },
    { id: 'circle', label: 'Дугуй' },
    { id: 'line', label: 'Шулуун' },
    { id: 'brush', label: 'Бийр' },
    { id: 'eraser', label: 'Баллуур' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 pb-3 border-b-2 border-[var(--outline)]">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange({ ...data, tool: t.id })}
            className={`bauhaus-btn px-3 py-1.5 text-xs ${
              data.tool === t.id
                ? 'bg-[var(--accent-yellow)] text-[var(--ink)]'
                : 'bg-white text-[var(--ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onChange({ ...data, fillShapes: !data.fillShapes })}
          className={`bauhaus-btn px-3 py-1.5 text-xs ${
            data.fillShapes
              ? 'bg-[var(--accent-blue)] text-white'
              : 'bg-white text-[var(--ink)]'
          }`}
        >
          Дүүргэлт: {data.fillShapes ? 'Тийм' : 'Хүрээ'}
        </button>

        <button
          type="button"
          onClick={() =>
            onChange({ ...data, shapes: data.shapes.slice(0, -1) })
          }
          className="bauhaus-btn px-2.5 py-1.5 text-xs bg-white text-[var(--ink)]"
          title="Буцах"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span>Буцах</span>
        </button>

        <button
          type="button"
          onClick={() => onChange({ ...data, shapes: [] })}
          className="bauhaus-btn px-2.5 py-1.5 text-xs bg-white text-[var(--ink)]"
          title="Цэвэрлэх"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={exportPng}
          className="bauhaus-btn px-3 py-1.5 text-xs bg-[var(--accent-yellow)] text-[var(--ink)] ml-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>PNG татах</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold mr-1">Өнгө:</span>
          {Object.entries(PAINT_PALETTE).map(([key, info]) => (
            <button
              key={key}
              type="button"
              title={info.label}
              aria-label={info.label}
              onClick={() => onChange({ ...data, colorKey: key })}
              className="w-8 h-8 border-2 border-[var(--outline)] cursor-pointer transition-transform hover:scale-105"
              style={{
                backgroundColor: info.hex,
                outline:
                  data.colorKey === key ? '3px solid var(--accent-blue)' : 'none',
                outlineOffset: '2px',
              }}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadPreset('house')}
            className="bauhaus-btn px-2.5 py-1 text-xs bg-white text-[var(--ink)]"
          >
            Байшин
          </button>
          <button
            type="button"
            onClick={() => loadPreset('ger')}
            className="bauhaus-btn px-2.5 py-1 text-xs bg-white text-[var(--ink)]"
          >
            Монгол гэр
          </button>
          <button
            type="button"
            onClick={() => loadPreset('car')}
            className="bauhaus-btn px-2.5 py-1 text-xs bg-white text-[var(--ink)]"
          >
            Машин
          </button>
        </div>
      </div>

      <div className="border-2 border-[var(--outline)] bg-white overflow-hidden">
        <canvas
          ref={canvasRef}
          width={600}
          height={310}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          className="block w-full h-auto cursor-crosshair touch-none"
          aria-label="Геометр дүрсээр зураг зурах талбар"
        />
      </div>
    </div>
  );
}
