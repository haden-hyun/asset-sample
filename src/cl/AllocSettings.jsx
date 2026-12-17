/*
 * 목표 설정 `/allocation/settings` — 14-allocation-settings.md(시안 assets/allocation-settings.html).
 * 1.1 카테고리 비중(c1–8, 86 + 46n, 1.2 보다 작으면 260) · 1.2 합계 · 저장 묶음(c9–12 sticky top 80, h260).
 * 저장 슬롯(02 §3.4): idle · saving · saved · fail · field(4xx) · conflict(409) · sample. X-09 이탈 확인 = save.jsx useLeaveGuard(링크 · 새로고침) + 헤더 묶음 칸.
 */
import { useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { CardError, InfoTip, Skeleton } from "./parts.jsx";
import { useLeaveGuard } from "./save.jsx";
import { errorCode } from "./states.jsx";
import { TipBand, TipHead, TipHero, TipNote, TipRow } from "./tip.jsx";
import { Check, MINUS, ScopePills, Track, TrackAxis, bandOf, fT, nameOf, nowStamp, p1, pp1, useAllocData, useF, useRowNav, useScope } from "./alloc-parts.jsx";

const snap = (v) => Math.min(100, Math.max(0, Math.round(v * 2) / 2));
const numv = (s) => { const t = String(s).replace(/[^\d.]/g, ""); return t === "" || Number.isNaN(+t) ? NaN : +t; };
const near100 = (v) => Math.abs(v - 100) < 0.05;
const show = (v) => (v % 1 ? v.toFixed(1) : String(v));

/** 묶음 하나의 편집기 — key = 묶음이라 묶음이 바뀌면 입력이 처음부터다 */
function Editor({ d, confirmRef }) {
  const qc = useQueryClient();
  const cats = d.categories;
  const init = useMemo(() => Object.fromEntries(cats.map((c) => [c.category_id, c.target_ratio_pct])), [cats]);
  const [base, setBase] = useState(init); // 저장된 목표(성공 · 최신 값 불러오기 때 바뀐다)
  const [draft, setDraft] = useState(init);
  const [raw, setRaw] = useState({}); // 입력 중 글자
  const [slot, setSlot] = useState({ s: "idle" }); // s: idle · saving · saved · fail · field · conflict · sample
  const [bad, setBad] = useState(() => new Set()); // 4xx 필드 오류 category_id
  // 축은 묶음이 바뀔 때만(입력 중 흔들리지 않게)
  const mx = useMemo(() => Math.max(40, Math.ceil((Math.max(...cats.map((c) => Math.max(c.current_ratio_pct, c.target_ratio_pct))) + 12) / 10) * 10), [cats]);
  const F = useF(mx);
  const sum = Object.values(draft).reduce((a, v) => a + v, 0);
  const ok = near100(sum);
  const changed = cats.filter((c) => Math.abs(draft[c.category_id] - base[c.category_id]) > 1e-9);
  const dirty = changed.length > 0;
  const { dialog, confirmLeave } = useLeaveGuard(dirty);
  confirmRef.current = confirmLeave;

  const save = useMutation({
    mutationFn: (t) => api.put(`/allocation/${d.scope_code}/targets`, { targets: Object.entries(t).map(([k, v]) => ({ category_id: +k, target_ratio_pct: v })) }),
  });
  const doSave = async () => {
    if (!dirty || !ok || slot.s === "saving") return;
    const t = { ...draft };
    setSlot({ s: "saving" });
    try {
      await save.mutateAsync(t);
      setBase(t);
      setSlot({ s: "saved", at: nowStamp() });
      qc.invalidateQueries({ queryKey: ["alloc"] });
    } catch (e) {
      const st = e?.status;
      if (st === 401) setSlot({ s: "idle" }); // O6 재로그인 모달이 뜬다. 상자 · 입력값은 그대로(자동 재전송 없음)
      else if (import.meta.env.VITE_SAMPLE && st === 403) setSlot({ s: "sample" });
      else if (st === 409) setSlot({ s: "conflict" });
      else if (st >= 400 && st < 500) {
        const ids = new Set((Array.isArray(e?.detail) ? e.detail : []).map((x) => x?.category_id).filter((x) => x != null));
        setBad(ids);
        setSlot({ s: "field", n: ids.size || 1 });
      } else setSlot({ s: "fail", code: errorCode(e) });
    }
  };
  const reload = async () => {
    const fresh = await qc.fetchQuery({ queryKey: ["alloc", d.scope_code], queryFn: () => api.get(`/allocation/${d.scope_code}`), staleTime: 0 });
    const t = Object.fromEntries((fresh?.categories || cats).map((c) => [c.category_id, c.target_ratio_pct]));
    setBase(t); setDraft(t); setRaw({}); setBad(new Set()); setSlot({ s: "idle" });
  };
  const setVal = (id, v) => {
    setRaw((r) => { const n = { ...r }; delete n[id]; return n; });
    if (Number.isNaN(v)) return; // 숫자가 아니면 이전 값으로
    setDraft((x) => ({ ...x, [id]: snap(v) }));
    setBad((b) => { if (!b.has(id)) return b; const n = new Set(b); n.delete(id); return n; });
    if (slot.s !== "saving") setSlot({ s: "idle" });
  };
  const fit = () => { // 가장 큰 항목에서 차이를 맞춘다
    const diff = 100 - sum;
    let k = cats.reduce((a, c) => (draft[c.category_id] > draft[a.category_id] ? c : a), cats[0]);
    if (diff < 0 && draft[k.category_id] + diff < 0) k = cats.find((c) => draft[c.category_id] + diff >= 0) || k;
    setVal(k.category_id, draft[k.category_id] + diff);
  };
  const undo = () => { setDraft(base); setRaw({}); setBad(new Set()); setSlot({ s: "idle" }); };

  // 트랙 툴팁(틀 B, 14 §3.5) — 입력 중 목표 기준
  const rowTip = (i) => {
    const c = cats[i], t = draft[c.category_id], bd = bandOf(t), o = Math.abs(c.current_ratio_pct - t) > bd + 1e-9;
    const sv = base[c.category_id], ch = Math.abs(t - sv) > 1e-9, oS = Math.abs(c.current_ratio_pct - sv) > bandOf(sv) + 1e-9;
    return (
      <>
        <TipHead chip={ch ? "바꾼 목표" : "저장된 목표"}>{c.category_name}</TipHead>
        <TipHero side={`목표 ${fT(t)} · ${pp1(c.current_ratio_pct - t)}`}>{p1(c.current_ratio_pct)}</TipHero>
        <TipRow k="허용 범위" viz={<TipBand cur={c.current_ratio_pct} tg={t} bd={bd} />}>{fT(t - bd)}–{fT(t + bd)}</TipRow>
        {ch && <TipRow k="저장된 목표">{fT(sv)} · {oS ? "범위 밖" : "범위 안"}</TipRow>}
        <TipRow k="판정">{o ? "◆ 범위 밖" : "● 범위 안"}</TipRow>
        <TipNote>허용 범위는 목표 비중의 25%와 5%p 중 작은 값이다.</TipNote>
      </>
    );
  };
  const rowSay = (i) => { const c = cats[i], t = draft[c.category_id], bd = bandOf(t); return `${c.category_name}, 현재 ${p1(c.current_ratio_pct)}, 목표 ${fT(t)}, 허용 ${fT(t - bd)}에서 ${fT(t + bd)}, ${Math.abs(c.current_ratio_pct - t) > bd ? "범위 밖" : "범위 안"}`; };
  const nav = useRowNav({ attr: "data-st", n: cats.length, tip: rowTip, say: rowSay });

  const df = 100 - sum;
  const name = nameOf(d);
  const s = slot.s;
  const badBox = s === "fail" || s === "field" || s === "conflict";
  return (
    <>
      <section className="al-card al-st c1-8" aria-labelledby="al-st-h">
        <div className="al-ch"><h2 id="al-st-h">카테고리 비중</h2><span className="al-sub">{name} · 허용 {d.band_rule || "5/25"}</span><InfoTip term="band" /><span className="al-sub">· 0.5%p 단위</span></div>
        <div className="al-sth" aria-hidden="true"><span>카테고리</span><TrackAxis mx={mx} /><span>목표</span><span>현재</span></div>
        <div className="al-stl al-host" {...nav.host} role="group" aria-label="카테고리 목표 비중. 화살표로 카테고리를 읽는다">
          {nav.tip}
          {cats.map((c, i) => {
            const id = c.category_id, t = draft[id], bd = bandOf(t), o = Math.abs(c.current_ratio_pct - t) > bd + 1e-9;
            const ch = Math.abs(t - base[id]) > 1e-9, e = bad.has(id);
            return (
              <div key={id} className={`al-str${ch ? " chg" : ""}${e ? " bad" : ""}${nav.on(i) ? " hl" : ""}`}>
                <span className="al-stn">{ch && <i className="dt" aria-hidden="true" />}<span className="nm">{c.category_name}</span>{ch && <span className="sh-sr">바뀜</span>}</span>
                <Track data-st={i} cur={c.current_ratio_pct} tgt={t} band={bd} out={o} was={ch ? base[id] : null} F={F} />
                <span className="al-stp">
                  <button type="button" aria-label={`${c.category_name} 0.5%p 내리기`} disabled={t <= 0} onClick={() => setVal(id, t - 0.5)}>{MINUS}</button>
                  <span className={`al-inp${e ? " bad" : ""}`}>
                    <input type="text" inputMode="decimal" value={raw[id] ?? show(t)} aria-label={`${c.category_name} 목표 비중(%)`}
                      aria-invalid={e || undefined} aria-describedby={e ? `al-ferr-${id}` : undefined}
                      onChange={(ev) => setRaw((r) => ({ ...r, [id]: ev.target.value }))}
                      onBlur={(ev) => { if (raw[id] != null) setVal(id, numv(ev.target.value)); }}
                      onKeyDown={(ev) => {
                        if (ev.key === "ArrowUp" || ev.key === "ArrowDown") { ev.preventDefault(); ev.stopPropagation(); const v = numv(ev.currentTarget.value); setVal(id, (Number.isNaN(v) ? t : v) + (ev.key === "ArrowUp" ? 0.5 : -0.5)); }
                        else if (ev.key === "Enter") { ev.preventDefault(); setVal(id, numv(ev.currentTarget.value)); }
                        else if (ev.key === "ArrowLeft" || ev.key === "ArrowRight" || ev.key === "Home" || ev.key === "End") ev.stopPropagation();
                      }} />
                    <span className="u">%</span>
                  </span>
                  <button type="button" aria-label={`${c.category_name} 0.5%p 올리기`} disabled={t >= 100} onClick={() => setVal(id, t + 0.5)}>+</button>
                </span>
                <span className={`al-stv${o ? " o" : ""}`}>{o && <span className="al-g" aria-hidden="true">◆</span>}{p1(c.current_ratio_pct)}</span>
                {e && <span className="al-ferr" id={`al-ferr-${id}`}>0–100, 0.5 단위</span>}
              </div>
            );
          })}
        </div>
        <div className="sh-sr" aria-live="polite">{nav.live}</div>
      </section>
      <section className="al-card al-sm c9-12" aria-labelledby="al-sm-h">
        <div className="al-ch"><h2 id="al-sm-h">합계</h2><span className="al-sub">{name}</span></div>
        <div className="al-sm-v"><b>{sum.toFixed(1)}</b><span className="u">%</span><span className={`df${ok ? "" : " o"}`}>{ok ? "차이 0" : df > 0 ? `${df.toFixed(1)}%p 남음` : `${(-df).toFixed(1)}%p 초과`}</span></div>
        <div className="al-sm-bar" role="img" aria-label={`합계 ${sum.toFixed(1)}%, 기준 100%`}><i style={{ width: `${Math.min(100, sum)}%` }} /><span className="t100" /></div>
        <div className="al-sm-l">
          <span className="chg">{dirty ? `바뀐 항목 ${changed.length} · ${changed.map((c) => `${c.category_name} ${fT(base[c.category_id])} → ${fT(draft[c.category_id])}`).join(" · ")}` : "바뀐 항목 없음"}</span>
          {!ok && <button type="button" className="al-btn-text" onClick={fit}>100%로 맞추기</button>}
        </div>
        <div className={`al-svbox${badBox ? " bad" : ""}`} role="status">
          {s === "saving" ? <span className="t"><b>저장 중</b></span>
            : s === "saved" && !dirty ? <><Check /><span className="t"><b>저장됨</b> · {slot.at} · {name} 목표</span></>
              : s === "sample" ? <span className="t"><b>저장되지 않음</b> · 샘플 사이트</span>
                : s === "fail" ? <><span className="t"><b>저장 실패</b>{slot.code ? ` · ${slot.code}` : ""}</span><button type="button" className="al-btn-text" onClick={doSave}>다시 시도</button></>
                  : s === "field" ? <span className="t"><b>저장 실패</b> · 입력값 확인 {slot.n}</span>
                    : s === "conflict" ? <><span className="t"><b>다른 곳에서 바뀐 목표</b></span><button type="button" className="al-btn-text" onClick={reload}>최신 값 불러오기</button></>
                      : !ok ? <span className="t"><b>합계 100%일 때 저장</b></span>
                        : dirty ? <span className="t"><b>저장 안 한 변경 {changed.length}</b> · 저장하면 목표 대비 · 홈 점검에 반영</span>
                          : <span className="t">저장된 목표 · {name}</span>}
        </div>
        <div className="al-sm-btns">
          <button type="button" className="al-btn al-gh" disabled={!dirty || s === "saving"} onClick={undo}>되돌리기</button>
          <button type="button" className="al-btn" disabled={!dirty || !ok || s === "saving"} onClick={doSave}>{s === "saving" ? "저장 중" : "목표 저장"}</button>
        </div>
      </section>
      {dialog}
    </>
  );
}

/** 목표 설정 `/allocation/settings`(14) */
export default function Settings() {
  const A = useAllocData();
  const { scope, pick, d } = useScope(A.managed);
  const confirmRef = useRef(null);
  // 헤더 묶음 칸: 저장 안 한 변경이 있으면 바꾸기 전에 O7(X-09)
  const onPick = async (k) => { if (confirmRef.current && !(await confirmRef.current())) return; pick(k); };
  return (
    <div className="al-grid">
      <ScopePills managed={A.managed} value={scope} onPick={onPick} />
      {A.loading ? (
        <>
          <section className="al-card al-st c1-8" aria-label="카테고리 비중"><div className="al-ch"><h2>카테고리 비중</h2></div><Skeleton h={194} className="al-mt8" /></section>
          <section className="al-card al-sm c9-12" aria-label="합계"><div className="al-ch"><h2>합계</h2></div><Skeleton h={120} className="al-mt8" />
            <div className="al-sm-btns"><button type="button" className="al-btn al-gh" disabled>되돌리기</button><button type="button" className="al-btn" disabled>목표 저장</button></div></section>
        </>
      ) : !d ? (
        <>
          <section className="al-card al-st c1-8" aria-label="카테고리 비중"><div className="al-ch"><h2>카테고리 비중</h2></div>
            {A.failed ? <CardError what="목표" error={A.error} onRetry={A.retry} h={192} className="al-mt8" /> : <p className="al-none">목표 관리 묶음 없음</p>}</section>
          <section className="al-card al-sm c9-12" aria-label="합계"><div className="al-ch"><h2>합계</h2></div>
            <div className="al-sm-btns al-sm-btns-b"><button type="button" className="al-btn al-gh" disabled>되돌리기</button><button type="button" className="al-btn" disabled>목표 저장</button></div></section>
        </>
      ) : <Editor key={d.scope_code} d={d} confirmRef={confirmRef} />}
    </div>
  );
}
