/* 데이터 › 수기 입력 `/data` — 17-data.md(시안 assets/data.html). 흐름 `/data/lineage` 는 Lineage.jsx(셸 패널 항목, 화면 안 하위 탭 없음).
   1.1 계좌 탭(48) · 2.1 정기 적재 시간대 띠(40, c1–7, 06:50–07:30에만) · 3.1 입력 폼(c1–7) · 3.2 실행 진행(c8–12, 제출 뒤에만 — 17 §8 #1 A)
   · 4.1 입력 내역(최근 10). 원천 /manual-entry, 제출 POST /manual-entry → /manual-entry/runs/{id} 2.5초 폴링.
   덮어쓰기 · 과거 날짜 · 이후 기록 조정은 계좌 원장(ledger)으로 Airflow check_ledger_date · upsert_cash_ledger 와 같은 규칙을 미리 적용한다.
   ?account=<id> 로 오면 그 계좌를 고른 채 연다(납입 · 입출금 · O4 수기 원장 행에서 오는 링크). */
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useHeadSub } from "./Shell.jsx";
import { CardError, EmptyState, Skeleton, WrapText } from "./parts.jsx";
import Lineage from "./Lineage.jsx";
import { useManualEntry } from "../lib/queries.js";
import { won } from "./format.js";
import { ConfirmModal } from "./overlay.jsx";
import { useSaveSlot } from "./save.jsx";
import { TipHead, TipHero, TipNote, TipRow } from "./tip.jsx";
import { useMarks } from "./dataMarks.jsx";
import "./data.css";

const BAD = "✖︎";
/** 날짜 MM/DD(03 §5-4) */
const md = (iso) => (iso ? `${String(iso).slice(5, 7)}/${String(iso).slice(8, 10)}` : "—");
const MINUS = "−";
const BLOCK = ["06:50", "07:30"];   // 정기 적재 시간(KST) — 서버도 같은 시간에 저장을 거절한다
const CASH_MODES = [["deposit", "납입액"], ["total", "총 납입액"]];
const BIG_CHANGE = 0.5;
/** 결과 → [태그 글, 태그 종류, 글리프] (17 §3.5 · §3.6) */
const OUTCOME = {
  running: ["진행 중", "acc"],
  success: ["완료", ""],
  partial: ["일부 실패", "part", "◐"],
  rejected: ["검증 실패", "part", "◐"],
  failed: ["실패", "bad", BAD],
  sample: ["저장되지 않음", ""],
};
/** 단계 4(원장 저장 · 재계산 · 화면 반영 · 알림) — task_id → 이름 */
const STEP_NAME = (s) => (/rebuild/.test(s.task_id) ? "재계산" : /refresh|view/.test(s.task_id) ? "화면 반영"
  : /report|notif|alert/.test(s.task_id) ? "알림" : /upsert|ledger|save/.test(s.task_id) ? "원장 저장" : s.label || s.task_id);
const STEP_STATE = { success: "ok", running: "run", queued: "wait", scheduled: "wait", skipped: "skip", upstream_failed: "skip", failed: "bad" };
const STEP_SAY = { ok: "완료", run: "진행 중", wait: "대기", skip: "건너뜀", bad: "실패" };

/** 쉼표 · 공백 허용 숫자 입력 → 숫자 | null(빈 칸) | NaN(잘못된 값) */
const num = (s) => {
  const t = String(s ?? "").replace(/[,\s]/g, "").replace(/^[−–]/, "-");
  return t === "" ? null : Number(t);
};
/** 지금(KST) ISO 문자열 — 날짜 [0,10), 시각 [11,16) */
const kstNow = () => new Date(Date.now() + 9 * 36e5).toISOString();
const todayKst = () => kstNow().slice(0, 10);
/** ISO → KST { d, hm, hms } */
const kstOf = (iso) => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const x = new Date(t + 9 * 36e5).toISOString();
  return { d: x.slice(0, 10), hm: x.slice(11, 16), hms: x.slice(11, 19) };
};
const ymd = (iso) => (iso ? String(iso).slice(2, 10).replace(/-/g, ".") : "—");
/** 요청 id(UUID v4). randomUUID 는 HTTPS · localhost 에서만 있어 평문 HTTP 는 getRandomValues 로 만든다 */
const newId = () => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
  (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
const qtyText = (q) => `${Number(q).toLocaleString("ko-KR", { maximumFractionDigits: 8 })}좌`;
const wonU = (v) => `${won(v)}원`;
/** 변화율 `+3.9%`(직전이 0 이하면 없음) · 큰 변화(감소 또는 ±50% 넘음) */
function change(old, next) {
  if (next == null || Number.isNaN(next) || next === old) return { text: "", big: false };
  const p = old > 0 ? (next - old) / old : null;
  return { text: p == null ? "" : `${p >= 0 ? "+" : MINUS}${(Math.abs(p) * 100).toFixed(1)}%`, big: next < old || (p != null && Math.abs(p) > BIG_CHANGE) };
}

/** 정기 적재 시간이면 true — 30초마다 다시 본다 */
function useBlocked() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const tick = () => { const t = kstNow().slice(11, 16); setOn(t >= BLOCK[0] && t < BLOCK[1]); };
    tick();
    const id = setInterval(tick, 30e3);
    return () => clearInterval(id);
  }, []);
  return on;
}

const Tag = ({ k }) => {
  const [t, cls, g] = OUTCOME[k] || OUTCOME.running;
  return <span className={`me-tg${cls ? ` ${cls}` : ""}`}>{g && <><span className="me-g" aria-hidden="true">{g}</span>{" "}</>}{t}</span>;
};

/* ── 1.1 계좌 탭(한 줄 막대 48): 쓰기 대상이라 헤더가 아닌 본문(02 §4.12). ←/→ 이동, ?account= ── */
function AccountBar({ accounts, acct, onPick }) {
  const ref = useRef(null);
  const onKeyDown = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d == null) return;
    e.preventDefault();
    const i = accounts.indexOf(acct), nx = accounts[(i + d + accounts.length) % accounts.length];
    onPick(nx.account_id);
    requestAnimationFrame(() => ref.current?.querySelector('[aria-selected="true"]')?.focus());
  };
  return (
    <section className="me-card me-bar c1-12" aria-label="수기 계좌">
      <div className="sh-pills" role="tablist" aria-label="수기 계좌" ref={ref} onKeyDown={onKeyDown}>
        {accounts.map((a) => {
          const on = a.account_id === acct.account_id;
          return <button key={a.account_id} type="button" role="tab" aria-selected={on} aria-pressed={on} tabIndex={on ? 0 : -1} onClick={() => onPick(a.account_id)}>{a.account_name}</button>;
        })}
      </div>
      <span className="me-meta">{acct.financial_institution} · {acct.kind === "fund" ? "펀드" : "예적금"} · {acct.last_date ? <>마지막 기록 <b>{md(acct.last_date)}</b></> : "기록 없음"}</span>
    </section>
  );
}

/** 입력 칸(높이 36). err 가 있으면 aria-invalid + 필드 아래 글(03 §5-3 `숫자만 입력` · `{필드} 필요` · `0보다 큰 값`) */
function Field({ id, label, hint, value, onChange, err, disabled, type = "text", max }) {
  return (
    <div className="me-fd">
      <label htmlFor={id}>{label}{hint && <small>{hint}</small>}</label>
      <input id={id} type={type} max={max} inputMode={type === "text" ? "decimal" : undefined} autoComplete="off" value={value} disabled={disabled}
        aria-invalid={err ? true : undefined} aria-describedby={err ? `${id}-e` : undefined} onChange={(e) => onChange(e.target.value)} />
      {err && <span className="me-fe" id={`${id}-e`}>{err}</span>}
    </div>
  );
}

/* ── 3.1 입력 폼 + O7 확인 창 ── */
function EntryForm({ acct, enabled, blocked, pending, onSubmitted, onSample }) {
  const fund = acct.kind === "fund";
  const [day, setDay] = useState(todayKst);
  const [v, setV] = useState({ qty: "", total: "", evaluation: "", deposit: "" });
  const [mode, setMode] = useState("deposit");   // 예적금: 납입액 | 총 납입액
  const direct = mode === "total";
  const [backdate, setBackdate] = useState(false);
  const [errs, setErrs] = useState({});
  const [fail, setFail] = useState(null);   // 서버 오류 한 줄(값은 유지)
  const slot = useSaveSlot();   // 제출 하나만 — 버튼 · Enter · 확정 연타를 막는다
  const busy = slot.busy;
  const [confirm, setConfirm] = useState(null);
  const rid = useRef(null);   // 같은 입력을 다시 보내면 같은 id → run 은 하나
  if (rid.current === null) rid.current = newId();
  const off = !enabled || blocked;

  const set = (k) => (x) => { setV((o) => ({ ...o, [k]: x })); rid.current = newId(); setErrs((e) => ({ ...e, [k]: null })); setFail(null); };
  // 원장 규칙: 같은 날짜 = 덮어씀(정정), 마지막 기록보다 이른 날짜 = 과거 날짜 확인 필요
  const ledger = acct.ledger || [];
  const exists = ledger.some(([d]) => d === day);
  const past = !exists && !!acct.last_date && !!day && day < String(acct.last_date);
  const before = ledger.filter(([d]) => d < day);
  const prev = before.length ? Number(before[before.length - 1][1]) : 0;
  const old = exists ? Number(ledger.find(([d]) => d === day)[1]) : prev;
  const deposit = num(v.deposit);
  const next = fund ? num(v.total) : direct ? num(v.total) : deposit > 0 ? prev + deposit : null;
  const later = ledger.filter(([d]) => d > day).length;
  const preview = !pending && next != null && !Number.isNaN(next) && next > 0 ? next : null;
  const chg = change(old, preview);
  const what = fund ? "납입원금" : "총 납입액";

  const cancelConfirm = useCallback(() => setConfirm(null), []);

  /** 값 검사 → 필드별 오류 | 확인 창 */
  function submit(e) {
    e.preventDefault();
    if (busy || pending || off) return;
    const body = { request_id: rid.current, account_id: acct.account_id, standard_date: day || null, allow_backdate: past && backdate };
    const E = {};
    const need = (k, x, name, { zero = false } = {}) => {
      if (Number.isNaN(x)) E[k] = "숫자만 입력";
      else if (x == null) E[k] = `${name} 필요`;
      else if (zero ? x < 0 : x <= 0) E[k] = zero ? "0 이상 값" : "0보다 큰 값";
    };
    if (fund) {
      Object.assign(body, { holding_quantity: num(v.qty), total_purchase_amount: num(v.total), evaluation_amount: num(v.evaluation) });
      need("qty", body.holding_quantity, "좌수");
      need("total", body.total_purchase_amount, "납입원금");
      if (body.evaluation_amount != null) need("evaluation", body.evaluation_amount, "평가금액");
    } else if (direct) {
      body.total_purchase_amount = num(v.total);
      need("total", body.total_purchase_amount, "총 납입액", { zero: true });
    } else {
      body.deposit_amount = deposit;
      need("deposit", deposit, "납입액");
    }
    const k = fund ? null : direct ? "total" : "deposit";
    const lows = ledger.filter(([d]) => d > day).map(([, t]) => Number(t));
    if (k && !E[k] && lows.length && Math.min(...lows) + (next - old) < 0) E[k] = "이후 기록이 음수가 됨";
    if (Object.keys(E).length) { setErrs(E); return; }
    setErrs({});
    const c = change(old, next);
    const rows = [["계좌", acct.account_name], [fund ? "결제일" : "납입일", md(day || todayKst())]];
    if (fund) rows.push(["좌수", qtyText(body.holding_quantity)], ["납입원금", wonU(body.total_purchase_amount)], ["평가금액", body.evaluation_amount != null ? wonU(body.evaluation_amount) : "—"]);
    else {
      if (!direct) rows.push(["납입액", wonU(body.deposit_amount)]);
      rows.push(["총 납입액", `${wonU(old)} → ${wonU(next)}`]);
    }
    const notes = [];
    if (exists) notes.push(`${md(day)} 기록 덮어씀`);
    if (past) notes.push(`마지막 기록 ${md(acct.last_date)} 이전 날짜로 저장`);
    if (!fund && later && next !== old) notes.push(`이후 기록 ${later}건 ${next > old ? "+" : MINUS}${wonU(Math.abs(next - old))}`);
    setConfirm({ body, rows, change: `${what} ${wonU(old)} → ${wonU(next)}${c.text ? ` · ${c.text}` : ""}${c.big ? " · 확인 필요" : ""}`, big: c.big, notes });
  }

  /** 입력 반영 — 창을 닫고 저장 버튼을 `저장 중`으로 막는다(17 §3.4) */
  function send() {
    if (!confirm) return;
    const { body } = confirm;
    setConfirm(null);
    slot.run(async () => {
      try {
        const r = await api.post("/manual-entry", body);
        rid.current = newId();
        setV({ qty: "", total: "", evaluation: "", deposit: "" });
        setBackdate(false);
        onSubmitted(r.run_id);
      } catch (x) {
        // 401 = 재로그인 모달(O6). 입력값은 그대로 두고 다시 보내지 않는다
        if (x?.status === 401) return;
        // 샘플 사이트(02 §3.6): 저장 대신 실행 진행 카드에 '저장되지 않음' 결과(17 §3.5)
        if (import.meta.env.VITE_SAMPLE && x?.status === 403) { onSample(); return; }
        setFail(`저장 실패 · ${x?.message || "서버 응답 없음"}`);
      }
    });
  }

  const nErr = Object.values(errs).filter(Boolean).length;
  return (
    <form className="me-fm" onSubmit={submit} noValidate>
      {!fund && (
        <div className="me-mode">
          <div className="sh-pills sh-sm" role="group" aria-label="입력 방식">
            {CASH_MODES.map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} disabled={off}
              onClick={() => { setMode(k); rid.current = newId(); setErrs({}); setFail(null); }}>{l}</button>)}
          </div>
        </div>
      )}
      <div className={`me-fg${fund ? "" : " me-fg-cash"}`}>
        <Field id="me-day" type="date" label={fund ? "결제일" : "납입일"} value={day} max={todayKst()} disabled={off}
          onChange={(x) => { setDay(x); setBackdate(false); rid.current = newId(); setFail(null); }} />
        {fund ? (
          <>
            <Field id="me-qty" label="좌수" value={v.qty} onChange={set("qty")} err={errs.qty} disabled={off} />
            <Field id="me-total" label="납입원금" hint="원" value={v.total} onChange={set("total")} err={errs.total} disabled={off} />
            <Field id="me-eval" label="평가금액" hint="원 · 선택 · 검증용" value={v.evaluation} onChange={set("evaluation")} err={errs.evaluation} disabled={off} />
          </>
        ) : direct ? (
          <Field id="me-total" label="총 납입액" hint="원" value={v.total} onChange={set("total")} err={errs.total} disabled={off} />
        ) : (
          <Field id="me-dep" label="납입액" hint="원 · 하루 합계" value={v.deposit} onChange={set("deposit")} err={errs.deposit} disabled={off} />
        )}
      </div>
      {preview != null && (
        <div className={`me-pv${chg.big ? " big" : ""}`}>
          {what} <b className="cl-num">{wonU(old)}</b> → <b className="cl-num">{wonU(preview)}</b>
          <span className="me-chg cl-num">{chg.text}{chg.big ? " · 확인 필요" : ""}</span>
        </div>
      )}
      {exists && <p className="me-nt"><span className="me-g" aria-hidden="true">◐</span>{md(day)} 기록 덮어씀</p>}
      {past && (
        <label className="me-ck">
          <input type="checkbox" checked={backdate} disabled={off} onChange={(e) => setBackdate(e.target.checked)} />
          과거 날짜로 저장<small>마지막 기록 {md(acct.last_date)} 이전</small>
        </label>
      )}
      <div className="me-fa">
        <button type="submit" className="me-btn" disabled={off || busy || pending || (past && !backdate)}>{busy || pending ? "저장 중" : "저장"}</button>
        {blocked ? <span className="me-why">{BLOCK[1]}부터 입력</span>
          : !enabled ? <span className="me-why">Airflow 연결 설정 없음</span>
          : nErr ? <span className="me-err1" role="alert">입력값 {nErr}곳 확인</span>
          : fail ? <span className="me-err1" role="alert">{fail}</span>
          : <span className="me-why">확인 창에서 값을 한 번 더 보여 준다</span>}
      </div>
      {confirm && (
        <ConfirmModal title="입력 확인" confirmLabel="입력 반영" busy={busy} onCancel={cancelConfirm} onConfirm={send} className="me-cf">
          <dl className="me-cf-rows">
            {confirm.rows.map(([k, x]) => <div key={k}><dt>{k}</dt><dd className="cl-num">{x}</dd></div>)}
          </dl>
          <p className={`me-cf-note${confirm.big ? " part" : ""}`}>{confirm.change}</p>
          {confirm.notes.map((n) => <p key={n} className="me-cf-note">{n}</p>)}
          <p className="me-cf-note">저장하면 원장 저장 · 재계산 · 화면 반영 순서로 실행한다.</p>
        </ConfirmModal>
      )}
    </form>
  );
}

/* ── 3.2 실행 진행(제출 뒤에만) — 단계 아이콘은 SVG(✓ 글자 금지, 03 §2), 실패만 ✖︎ ── */
const ICO = {
  ok: <svg className="me-si ok" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  run: <svg className="me-si run" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="var(--hair)" strokeWidth="2" /><circle className="arc" cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="10 28" strokeLinecap="round" /></svg>,
  wait: <svg className="me-si wait" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
  skip: <svg className="me-si skip" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /></svg>,
  bad: <span className="me-g bad me-si-g" aria-hidden="true">{BAD}</span>,
};
const SAMPLE_STEPS = ["원장 저장", "재계산", "화면 반영", "알림"].map((label) => ({ task_id: label, label, state: "skipped" }));

function RunBody({ r, acct, at, airflowUi, runId }) {
  const steps = r.steps?.length ? r.steps : SAMPLE_STEPS;
  const failed = r.failed_step && steps.find((s) => s.task_id === r.failed_step);
  const end = [...steps].reverse().map((s) => s.end_date || s.end).find(Boolean);
  const endK = end ? kstOf(end) : kstOf(new Date().toISOString());
  const link = airflowUi && runId && `${airflowUi.replace(/\/$/, "")}/dags/account_upsert_manual_position_ledger/runs/${encodeURIComponent(runId)}`;
  const result = r.outcome === "success" ? (r.rebuild_skipped ? "원장 저장 · 자산은 내일 아침 반영" : `원장 · 자산 반영 완료 · ${md(endK.d)} ${endK.hm}`)
    : r.outcome === "partial" ? <span className="me-err1">원장 저장됨 · {failed ? STEP_NAME(failed) : "후속 단계"} 실패</span>
    : r.outcome === "rejected" ? <span className="me-err1">검증 실패 · 원장 변경 없음{r.error ? ` · ${r.error}` : ""}</span>
    : r.outcome === "failed" ? <span className="me-err1">저장 실패{r.error ? ` · ${r.error}` : ""}</span>
    : r.outcome === "sample" ? "샘플 사이트라 원장에 저장되지 않는다."
    : null;
  return (
    <>
      <div className="me-ch">
        <h2 id="me-run-h">실행 진행</h2>
        <span className="me-sub">{acct.account_name} · 요청 {md(at.d)} {at.hm}</span>
      </div>
      <div aria-live="polite">
        <div className="me-run-h">
          <Tag k={r.outcome} />
          {r.outcome === "running" && <span>{r.queued_suspect ? "대기 중 · Airflow 확인" : "2.5초마다 확인"}</span>}
        </div>
        <ol className="me-steps">
          {steps.map((s) => {
            const st = STEP_STATE[s.state] || "wait";
            const t = st === "ok" || st === "bad" ? kstOf(s.end_date || s.end || s.start_date || s.start || "")?.hms : st === "run" ? "실행 중" : "";
            return (
              <li key={s.task_id} data-s={st}>
                {ICO[st]}
                <span>{STEP_NAME(s)}<span className="sr-only"> {STEP_SAY[st]}</span>
                  {/rebuild/.test(s.task_id) && st === "skip" && r.outcome !== "sample" && <span className="me-why"> · 내일</span>}</span>
                <span className="me-tm cl-num">{t || ""}</span>
              </li>
            );
          })}
        </ol>
        {(result || link) && (
          <div className="me-run-r">{result}{link && <a className="me-lnk" href={link} target="_blank" rel="noreferrer">Airflow 로그</a>}</div>
        )}
      </div>
    </>
  );
}

function RunCard({ job, acct, airflowUi, onDone }) {
  const sample = job.kind === "sample";
  const q = useQuery({
    queryKey: ["manual-run", job.runId],
    queryFn: () => api.get(`/manual-entry/runs/${encodeURIComponent(job.runId)}`),
    enabled: !sample,
    refetchInterval: (query) => (query.state.data && query.state.data.outcome !== "running" ? false : 2500),
  });
  const r = sample ? { outcome: "sample", steps: SAMPLE_STEPS } : q.data;
  const finished = !sample && r && r.outcome !== "running";
  useEffect(() => { if (finished) onDone(r.outcome); }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (q.isError) onDone("error"); }, [q.isError]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="me-card c8-12" aria-labelledby="me-run-h">
      {r ? <RunBody r={r} acct={acct} at={job.at} airflowUi={airflowUi} runId={job.runId} /> : (
        <>
          <div className="me-ch"><h2 id="me-run-h">실행 진행</h2><span className="me-sub">{acct.account_name} · 요청 {md(job.at.d)} {job.at.hm}</span></div>
          {q.isError ? <CardError what="진행 상태" q={q} className="me-mt8" /> : <Skeleton rows={3} className="me-mt8" />}
        </>
      )}
    </section>
  );
}

/* ── 4.1 입력 내역(최근 10) — 행 hover 틀 A(커서 추종, 키보드는 행 아래) ── */
const RESULT_SAY = {
  success: "원장 저장 · 재계산 · 화면 반영까지 마쳤다.",
  partial: "원장은 저장됐고 화면 반영이 실패했다. 다음 정기 적재 때 다시 반영한다.",
  rejected: "이후 기록보다 총 납입액이 작아 원장을 바꾸지 않았다.",
  failed: "원장에 저장하지 못했다. 입력값을 확인하고 다시 저장한다.",
  running: "원장 저장 · 재계산 · 화면 반영을 진행 중이다.",
};
const atOf = (x) => kstOf(x.submitted_at) || { d: "", hm: "" };
function histBody(x) {
  const c = x.conf || {};
  if (c.deposit_amount != null) return `납입 ${wonU(c.deposit_amount)}`;
  if (c.holding_quantity != null) return `납입원금 ${wonU(c.total_purchase_amount)}`;
  return `총 납입액 ${wonU(c.total_purchase_amount)}`;
}
function History({ rows, names, kinds }) {
  const keys = rows.map((_, i) => i);
  const say = (i) => { const x = rows[i], a = atOf(x); return `${md(a.d)} ${a.hm} ${names[x.account_id] || x.account_id} ${(OUTCOME[x.outcome] || OUTCOME.running)[0]}`; };
  const tip = (i) => {
    const x = rows[i];
    if (!x) return null;
    const c = x.conf || {}, a = atOf(x), fund = kinds[x.account_id] === "fund" || c.holding_quantity != null;
    const v = c.total_purchase_amount ?? c.deposit_amount;
    return (
      <>
        <TipHead chip={(OUTCOME[x.outcome] || OUTCOME.running)[0]}>{names[x.account_id] || x.account_id}</TipHead>
        <TipHero side={c.total_purchase_amount != null ? (fund ? "납입원금" : "총 납입액") : "납입액"}>{v != null ? wonU(v) : "—"}</TipHero>
        <TipRow k="기준일">{ymd(c.standard_date)}</TipRow>
        <TipRow k="요청">{md(a.d)} {a.hm}</TipRow>
        {c.deposit_amount != null && <TipRow k="납입">{wonU(c.deposit_amount)}</TipRow>}
        <TipNote>{RESULT_SAY[x.outcome] || ""}</TipNote>
      </>
    );
  };
  const mk = useMarks("data-r", { keys, say, tip, place: "below", keyPlace: "below", cursor: true });
  return (
    <section className="me-card c1-12" aria-labelledby="me-hi-h">
      <div className="me-ch"><h2 id="me-hi-h">입력 내역</h2><span className="me-sub">최근 {rows.length || 10}</span></div>
      {!rows.length ? <EmptyState title="입력 내역 없음" body="저장한 입력이 여기에 최근 10건까지 남는다." /> : (
        <div className="me-tscroll" {...mk.host} aria-label="입력 내역 — 화살표로 행을 읽는다">
          <table className="me-tb">
            <caption className="sr-only">입력 내역 최근 {rows.length}건</caption>
            <thead><tr><th scope="col">일시</th><th scope="col">계좌</th><th scope="col">기준일</th><th scope="col">내용</th><th scope="col">상태</th></tr></thead>
            <tbody>
              {rows.map((x, i) => {
                const a = atOf(x);
                return (
                  <tr key={x.request_id || i} data-r={i} className={mk.on(i) ? "hv-me" : undefined}>
                    <td className="n">{md(a.d)} {a.hm}</td>
                    <td>{names[x.account_id] || x.account_id}</td>
                    <td className="n">{md(x.conf?.standard_date)}</td>
                    <td className="n">{histBody(x)}</td>
                    <td><Tag k={x.outcome} />{x.error_text && <WrapText className="me-why2" text={x.error_text} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {mk.tip}{mk.live}
    </section>
  );
}

/** 상태 틀(17 §4): 로딩 · 오류 · 빈 */
function Frame({ kind, q }) {
  if (kind === "empty") {
    return (
      <div className="me-grid">
        <section className="me-card c1-12" aria-labelledby="me-e-h">
          <div className="me-ch"><h2 id="me-e-h">수기 입력</h2></div>
          <EmptyState title="수기 계좌 없음" body="IRP · DC · 적금 · 청약 계좌를 등록하면 나타난다." />
        </section>
      </div>
    );
  }
  const err = kind === "error";
  return (
    <div className="me-grid" aria-busy={!err || undefined}>
      <section className="me-card me-bar c1-12" aria-label="수기 계좌">{!err && <Skeleton rows={1} className="me-bskel" />}</section>
      <section className="me-card c1-7" aria-labelledby="me-fm-h">
        <div className="me-ch"><h2 id="me-fm-h">입력</h2></div>
        {err ? <CardError what="수기 계좌" q={q} className="me-mt8" /> : <Skeleton rows={3} className="me-mt8" />}
      </section>
      {!err && (
        <section className="me-card c1-12" aria-labelledby="me-hi-h">
          <div className="me-ch"><h2 id="me-hi-h">입력 내역</h2></div>
          <Skeleton rows={3} className="me-mt8" />
        </section>
      )}
    </div>
  );
}

/** 수기 입력 화면 */
function Manual() {
  const qc = useQueryClient();
  const q = useManualEntry();
  const [sp, setSp] = useSearchParams();
  const d = q.data;
  const accounts = d?.accounts || [];
  const acct = accounts.find((a) => a.account_id === sp.get("account")) || accounts[0];
  const [job, setJob] = useState(null);   // { runId, at } | { kind: "sample", at }
  const [pending, setPending] = useState(false);   // 진행 중 run 이 끝나야 다음 입력(미리 보기 · 원장이 갱신된 뒤)
  const blocked = useBlocked();
  useHeadSub(q.isLoading || q.isError ? "" : `수기 계좌 ${accounts.length}`);

  const pick = (k) => {
    setSp((p) => { p.set("account", k); return p; }, { replace: true });
    setJob(null); setPending(false);
  };
  const now = () => { const k = kstOf(new Date().toISOString()); return { d: k.d, hm: k.hm }; };
  const submitted = (runId) => { setJob({ runId, at: now() }); setPending(true); qc.invalidateQueries({ queryKey: ["manual-entry"] }); };
  function done(outcome) {
    setPending(false);
    // 원장이 바뀌었으면 자산 · 성과 화면도 새로 불러온다(입력 화면 포함), 아니면 입력 화면만
    if (outcome === "success" || outcome === "partial") qc.invalidateQueries({ predicate: (x) => x.queryKey[0] !== "manual-run" });
    else qc.invalidateQueries({ queryKey: ["manual-entry"] });
  }

  if (q.isLoading) return <Frame kind="loading" />;
  if (q.isError) return <Frame kind="error" q={q} />;
  if (!acct) return <Frame kind="empty" />;
  const names = Object.fromEntries(accounts.map((a) => [a.account_id, a.account_name]));
  const kinds = Object.fromEntries(accounts.map((a) => [a.account_id, a.kind]));
  return (
    <div className="me-grid">
      <AccountBar accounts={accounts} acct={acct} onPick={pick} />
      {blocked && (
        <section className="me-card me-band c1-7" aria-label="정기 적재 시간대" role="status">
          <span className="me-g part" aria-hidden="true">◐</span>
          <span className="me-bt"><b>정기 적재 중</b> · {BLOCK[0]}–{BLOCK[1]} 입력 중지 · {BLOCK[1]}부터 입력</span>
        </section>
      )}
      <section className="me-card c1-7" aria-labelledby="me-fm-h">
        <div className="me-ch"><h2 id="me-fm-h">입력</h2><span className="me-sub">{acct.account_name} · {acct.financial_institution}</span></div>
        <EntryForm key={acct.account_id} acct={acct} enabled={d.enabled !== false} blocked={blocked} pending={pending}
          onSubmitted={submitted} onSample={() => setJob({ kind: "sample", at: now() })} />
      </section>
      {job && <RunCard key={job.runId || job.at.hm} job={job} acct={acct} airflowUi={d.airflow_ui} onDone={done} />}
      <History rows={(d.recent || []).slice(0, 10)} names={names} kinds={kinds} />
    </div>
  );
}

/** 데이터 2화면 — tab = "manual"(/data) | "lineage"(/data/lineage). 화면 제목 · 그룹은 셸 헤더가 그린다(화면 안 h1 · 하위 탭 없음) */
export default function Data({ tab = "manual" }) {
  return tab === "lineage" ? <Lineage /> : <Manual />;
}
