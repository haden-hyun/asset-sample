/*
 * 쏠림 점검 `/concentration` — 12-concentration.md 규격(시안 docs/redesign/assets/concentration.html).
 * 카드 1장 `쏠림 규칙`(A-02): 판정 · 규칙 · 경고 기준 대비 % 구간 띠 · 현재 / 경고 기준. 경고에 가까운 순, 공통 축 0–125%.
 * 결정(2026-12-17, 12 §8 권장): 숫자 열 = 경고 기준(A), 경고 넘은 끝 라벨 = ink(A).
 * 제목 · 기준일은 셸 헤더. 상태는 카드 단위(§4). hover = 행 intent("mark") 틀 C(넓은 행 = 커서 추종, 키보드 = 행 아래), tbody 하나가 키보드 호스트.
 */
import { Fragment, useCallback, useMemo, useState } from "react";
import { useXray } from "../lib/queries.js";
import { CardError, EmptyState, Skeleton } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import "./conc.css";

/** 규칙 id → [이름, 이유(null = 값으로 만든다)] — 평서문 ~다(12 §3 이유 문안) */
const RULE = {
  UNMANAGED_ASSETS: ["목표 밖 자산", "목적자금·유동성처럼 일부러 뺀 자산을 포함한다. 목표가 없으면 리밸런싱에서 빠진다."],
  TOP5_CONCENTRATION: ["상위 5종목", "상위 5종목이 클수록 나머지 종목의 분산 효과가 작아진다."],
  SINGLE_POSITION: ["최대 종목", null],
  EFFECTIVE_N: ["실질 종목 수", null],
  SINGLE_ACCOUNT: ["최대 계좌", "한 계좌에 몰리면 금융사 장애·세제 변화에 한꺼번에 묶인다."],
  FX_EXPOSURE: ["외화 비중", "환율이 1% 움직이면 이 비중의 1%만큼 총자산이 함께 움직인다."],
};
/** 판정 → [글리프, 클래스, 글자] (03 §2-1) */
const VD = { pass: ["●", "ok", "정상"], caution: ["◐", "part", "주의"], warn: ["◆", "warn", "경고"], unknown: ["—", "na", "확인 불가"] };
const SEV = { warn: 3, caution: 2, pass: 1, unknown: 0 };
const le = (r) => r.id === "EFFECTIVE_N"; // '이하이면 나쁨'
const op = (r) => (le(r) ? "≤" : "≥");
/** %는 소수 1자리까지(정수면 생략), 실질 종목 수는 소수 1자리 */
const fv = (r, v) => (v == null ? "—" : r.unit === "%" ? `${+(+v).toFixed(1)}%` : (+v).toFixed(1));
const short = (s) => String(s || "").replace(/\(샘플\)$/, "");
/** 총자산 보조 글자 `1억` · `8,400만` */
const manK = (v) => {
  const a = Math.abs(v || 0);
  if (a >= 1e8) return `${(Math.round(a / 1e7) / 10).toString().replace(/\.0$/, "")}억`;
  if (a >= 1e4) return `${(Math.round(a / 1e3) / 10).toLocaleString("ko-KR")}만`;
  return `${Math.round(a).toLocaleString("ko-KR")}원`;
};

/** /risk/xray → 행 모형(비율 · 주의선 환산 · 이유 · 여유), 경고에 가까운 순 */
function model(d) {
  const rows = (d?.rules || []).map((r) => {
    const v = r.value == null ? null : +r.value;
    const warn = r.threshold?.warn, caution = r.threshold?.caution;
    const x = { ...r, v, warn, caution };
    // 경고 기준 대비 %: '이상이면 나쁨' = 현재 ÷ 경고, '이하이면 나쁨' = 경고 ÷ 현재. 주의선도 같은 식(03 §3-3)
    x.ratio = v == null || !warn ? null : (le(r) ? (v > 0 ? warn / v : Infinity) : v / warn) * 100;
    x.cr = !warn || caution == null ? 100 : (le(r) ? warn / caution : caution / warn) * 100;
    x.name = RULE[r.id]?.[0] || r.label;
    x.why = RULE[r.id]?.[1]
      || (r.id === "SINGLE_POSITION" ? `${short(r.detail)} · 이 종목이 10% 빠지면 전체가 약 ${v == null ? "—" : (v / 10).toFixed(1)}% 빠진다.`
        : r.id === "EFFECTIVE_N" ? `실제 보유는 ${d.position_count}종목이고 비중을 반영하면 약 ${v == null ? "—" : Math.round(v)}종목이다.`
          : r.detail);
    x.room = v == null || warn == null ? null : le(r) ? v - warn : warn - v;
    return x;
  });
  // 비율(반올림 %) 내림차순, 같으면 판정 무거운 쪽, 확인 불가는 끝(12 §3 정렬)
  rows.sort((a, b) => (Math.round(b.ratio ?? -1) - Math.round(a.ratio ?? -1)) || (SEV[b.verdict] ?? 0) - (SEV[a.verdict] ?? 0));
  const fin = rows.map((r) => r.ratio).filter((v) => v != null && Number.isFinite(v));
  const max = Math.max(125, Math.ceil(Math.max(0, ...fin) / 25) * 25); // 공통 축 0–125%(넘으면 25 단위)
  return { rows, max };
}

/** 구간 띠(트랙 3띠 + 현재 막대 + 경고선 + 끝 % 라벨) — mini = 툴팁 ③ 미니 띠(높이 10, 라벨 없음) */
function Band({ r, max, mini = false }) {
  const X = (p) => `${(Math.min(Number.isFinite(p) ? p : max, max) / max) * 100}%`;
  const cr = Math.min(r.cr, 100);
  return (
    <span className={mini ? "cc-mb" : "cc-xb"} aria-hidden="true">
      <i className="cc-bd cc-ok" style={{ left: 0, width: X(cr) }} />
      <i className="cc-bd cc-part" style={{ left: X(cr), width: `calc(${X(100)} - ${X(cr)})` }} />
      <i className="cc-bd cc-warn" style={{ left: X(100), right: 0 }} />
      {r.ratio != null && <i className="cc-vb" style={{ width: X(r.ratio) }} />}
      <i className="cc-lim" style={{ left: X(100) }} />
      {!mini && r.ratio != null && <span className="cc-pl cl-num" style={{ left: X(r.ratio) }}>{Number.isFinite(r.ratio) ? `${Math.round(r.ratio)}%` : "—"}</span>}
    </span>
  );
}

const pctTxt = (r) => (r.ratio == null || !Number.isFinite(r.ratio) ? "확인 불가" : `${Math.round(r.ratio)}%`);
const sayOf = (r) => `${r.name}, ${(VD[r.verdict] || VD.unknown)[2]}, 현재 ${fv(r, r.v)}, 경고 기준 ${op(r)}${fv(r, r.warn)}, 경고 기준 대비 ${pctTxt(r)}`;

/** 툴팁(틀 C): ① 이름 + 판정 칩 ② 현재 / 경고 ③ 미니 띠 · 경고까지 · 주의 기준 ④ 펼침 안내(이유는 펼친 행에만 — hover E S14) */
function RuleTip({ r, max }) {
  const unit = r.unit === "%" ? "p" : "";
  const room = r.room == null ? "—" : r.room > 0 ? `${fv(r, r.room)}${unit} 남음` : `${fv(r, -r.room)}${unit} 넘음`;
  return (
    <>
      <TipHead chip={(VD[r.verdict] || VD.unknown)[2]}>{r.name}</TipHead>
      <TipHero side={`/ ${op(r)}${fv(r, r.warn)}`}>{fv(r, r.v)}</TipHero>
      <TipRow k="경고 기준 대비" viz={<Band r={r} max={max} mini />}>{r.ratio == null ? "—" : pctTxt(r)}</TipRow>
      <TipRow k="경고까지">{room}</TipRow>
      <TipRow k="주의 기준">{op(r)}{fv(r, r.caution)}</TipRow>
      <TipNote>{r.v == null ? "값을 계산할 원천이 없어 판정하지 않는다." : "누르면 이유를 펼친다."}</TipNote>
    </>
  );
}

const CHEV = <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>;

function RulesTable({ d }) {
  const { rows, max } = useMemo(() => model(d), [d]);
  const X = (p) => `${(p / max) * 100}%`;
  const [open, setOpen] = useState(() => new Set());
  const toggle = (id) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // 키보드(G2): tbody 하나가 호스트. 포커스 = 첫 행, ↑/↓ · ←/→ · Home/End, Esc. 마우스 = useMarkHost(머무름 200ms, 커서 추종)
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const mk = useMarkHost("data-row");
  const go = useCallback((i) => { setCur(i); if (i >= 0) setLive(sayOf(rows[i])); }, [rows]);
  const onKeyDown = (e) => {
    const n = rows.length;
    if (!n) return;
    const to = { ArrowDown: cur + 1, ArrowRight: cur + 1, ArrowUp: cur - 1, ArrowLeft: cur - 1, Home: 0, End: n - 1 }[e.key];
    if (e.key === "Escape") { setCur(-1); return; }
    if (to == null) return;
    e.preventDefault();
    go(cur < 0 && (e.key === "ArrowUp" || e.key === "ArrowLeft") ? n - 1 : Math.max(0, Math.min(n - 1, to)));
  };
  const onFocus = (e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && cur < 0) go(0); };
  const onBlur = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setCur(-1); };
  const host = mk.ref;
  const hovI = mk.hov ? mk.hov.i : -1;
  const ti = hovI >= 0 ? hovI : cur;
  const me = ti;
  const cursor = mk.hov && mk.hov.how === "hover" && mk.hov.pt;
  const rowEl = (i) => mk.host.current?.querySelector(`[data-row="${i}"]`);
  return (
    <>
      <table className="cc-xr">
        <caption className="sr-only">쏠림 규칙별 판정, 경고 기준 대비 비율, 현재 값과 경고 기준</caption>
        <colgroup><col className="cc-cv" /><col className="cc-cn" /><col /><col className="cc-cd" /></colgroup>
        <thead><tr>
          <th scope="col">판정</th><th scope="col">규칙</th>
          <th scope="col"><span className="sr-only">경고 기준 대비</span>
            <div className="cc-xax cl-num" aria-hidden="true">{[0, 50, 100].map((t) => <span key={t} style={{ left: X(t) }}>{t}%</span>)}</div></th>
          <th scope="col">현재 / 경고 기준</th>
        </tr></thead>
        <tbody ref={host} tabIndex={0} aria-label="쏠림 규칙 · 경고에 가까운 순 · 화살표로 행마다 읽는다 · 규칙 이름을 누르면 이유를 펼친다"
          onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}>
          {rows.map((r, i) => {
            const [g, c, t] = VD[r.verdict] || VD.unknown;
            const on = open.has(r.id);
            return (
              <Fragment key={r.id}>
                <tr className={`cc-rw${me === i ? " hv-me" : ""}`} data-row={i} onClick={() => toggle(r.id)}>
                  <td><span className={`cc-vd${c === "na" ? " cc-na" : ""}`}><span className={`cc-g cc-${c}`} aria-hidden="true">{g}</span>{t}</span></td>
                  <td><button type="button" className="cc-rn" aria-expanded={on} aria-controls={`cc-why-${r.id}`} onClick={(e) => { e.stopPropagation(); toggle(r.id); }}>{CHEV}<span>{r.name}</span></button></td>
                  <td><Band r={r} max={max} /><span className="sr-only">경고 기준 대비 {pctTxt(r)}</span></td>
                  <td className="cc-dv cl-num"><b>{fv(r, r.v)}</b> / {op(r)}{fv(r, r.warn)}</td>
                </tr>
                <tr className="cc-why" id={`cc-why-${r.id}`} hidden={!on}>
                  <td /><td colSpan={3}>{r.why} <span className="cc-wn cl-num">· 주의 {op(r)}{fv(r, r.caution)} · 경고 {op(r)}{fv(r, r.warn)}</span></td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <div className="sr-only" aria-live="polite">{live}</div>
      {ti >= 0 && rows[ti] && (
        <Tip anchor={cursor ? mk.hov.pt : () => rowEl(ti)} place={cursor ? "cursor" : "below"} frame="C"><RuleTip r={rows[ti]} max={max} /></Tip>
      )}
    </>
  );
}

/** 머리 오른쪽 요약 `● 정상 5 · ◐ 주의 1 · ◆ 경고 0` */
function Summary({ rules }) {
  const n = { pass: 0, caution: 0, warn: 0 };
  rules.forEach((r) => { if (r.verdict in n) n[r.verdict]++; });
  return (
    <span className="cc-sum">
      <span><span className="cc-g cc-ok" aria-hidden="true">●</span>정상 <b className="cl-num">{n.pass}</b></span>
      <span><span className="cc-g cc-part" aria-hidden="true">◐</span>주의 <b className="cl-num">{n.caution}</b></span>
      <span><span className="cc-g cc-warn" aria-hidden="true">◆</span>경고 <b className="cl-num">{n.warn}</b></span>
    </span>
  );
}

export function Concentration() {
  const q = useXray();
  const d = q.data;
  const ok = !q.isLoading && !q.isError && d?.has_data !== false && (d?.rules || []).length > 0;
  return (
    <section className={`cc-card${q.isError ? " cc-err" : ""}`} aria-labelledby="cc-h">
      <div className="cc-ch">
        <h2 id="cc-h">쏠림 규칙</h2>
        {!q.isLoading && !q.isError && <span className="cc-sub">{ok ? `전체 자산 · ${manK(d.total_krw)} · ${d.position_count}종목` : "전체 자산"}</span>}
        {ok && <Summary rules={d.rules} />}
      </div>
      {q.isLoading ? <Skeleton rows={4} className="cc-mt8" />
        : q.isError ? <CardError what="쏠림 점검" q={q} className="cc-mt8" />
          : !ok ? <EmptyState title="보유 없음" body="보유 종목이 생기면 다음 적재 뒤 규칙을 계산한다." />
            : <RulesTable d={d} />}
    </section>
  );
}

export default Concentration;
