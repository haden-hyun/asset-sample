/* 관리 › 색상 `/data/colors` — 03 §1 토큰을 사람이 읽는 레퍼런스(proposals/ia-v2 §8-2, 02 §4.14 · G-21).
   값은 src/styles/tokens.css 한 곳에서 읽는다: 원문을 ?raw 로 받아 :root 블록을 범위 클래스(.cm-tk · .cm-dark · .cm-global)로 옮긴
   사본을 <style> 로 넣는다(사본 파일 없음). 라이트 · 다크를 늘 나란히 그리고, 대비비는 화면에서 계산한다(그 범위에서 토큰을 풀어
   캔버스에 합성 → WCAG 상대 휘도). 상승색 · 색각은 이 화면 미리보기 전용이다(표시 설정 O3 값을 바꾸지 않는다). hover · 연동 없음. */
import { useLayoutEffect, useRef, useState } from "react";
import TOKENS from "../styles/tokens.css?raw";
import { HeadControls, useHeadSub } from "./Shell.jsx";
import "./colors.css";

/* ── 범위 사본(proposals/ia-v2/build.mjs 와 같은 변환) ── */
function scopeTokens(src) {
  const out = src
    .replace(/\r\n/g, "\n")   // 윈도 작업 폴더(CRLF)에서 빌드해도 아래 \n 패턴이 맞게
    .replace(/@media \(prefers-color-scheme: dark\)\{[\s\S]*?\n\}\n/, "")   // OS 다크 블록 — 견본은 늘 .cm-dark 로 다크를 고른다
    .replace(/@media \(prefers-reduced-motion[\s\S]*?\n\}\n/, "")
    .replace(':root[data-theme="dark"]{', ".cm-tk.cm-dark{")
    .replace(/:root,\s*:root\[data-sign="kr"\]\s*\{/, ".cm-tk{")
    .replace(/:root\[data-sign="global"\]\s*\{/, ".cm-tk.cm-global{")
    .replace(/:root\s*\{/g, ".cm-tk{");
  return /:root/.test(out) ? null : out; // 블록 머리가 바뀌어 옮기지 못하면 견본을 그리지 않는다(틀린 값을 보이지 않게)
}
const SCOPED = scopeTokens(TOKENS);

/* ── 표 정의(03 §1-3 · §1-5 · §1-6 · §1-10 · §1-11) ── */
const TXT = [["--ink", "제목 · 숫자", 4.5], ["--body", "본문", 4.5], ["--muted", "보조 글자", 4.5], ["--accent", "링크 · 활성", 4.5],
  ["--rise", "상승 손익", 4.5], ["--fall", "하락 손익", 4.5], ["--q-ok", "정상", 4.5], ["--q-part", "주의 · 지연", 4.5], ["--q-bad", "실패", 4.5],
  ["--st-warn", "범위 밖", 4.5], ["--faint", "선 · 표식 전용", 3], ["--hair-strong", "0선 · 표 머리선", 3]];
const SURF = [["--canvas", "바탕"], ["--surface", "카드"], ["--sunk", "오목"], ["--surface-2", "떠 있는 면"]];
const PAL = [
  ["범주", ["--c1", "--c2", "--c3", "--c4", "--c5", "--c6"], () => "--on-cat"],
  ["계좌 묶음", ["--a-invest", "--a-crypto", "--a-cash", "--a-isa", "--a-pension", "--a-retire"], (t) => t.replace("--a-", "--on-a-")],
  ["유동성", ["--l-free", "--l-cond", "--l-lock"], (t) => t.replace("--l-", "--on-l-")],
  ["흐름 그룹", ["--g-market", "--g-account", "--g-dividend"], () => null],
];
const COMP = [["--flow-in", "--accent", "입금 · 손익 아님"], ["--flow-out", "--faint", "출금"], ["--trade-buy", "--accent", "매수"], ["--trade-sell", "--faint", "매도"],
  ["--db-band", "accent 18%", "목표 허용 띠"], ["--db-out", "--st-warn", "범위 밖 점"], ["--line-mine", "--accent", "내 투자 선"], ["--line-index", "--faint", "지수 선"],
  ["--series-deposit", "값", "입금 · 원금 시리즈"], ["--databar", "accent 45%", "표 안 데이터 막대"], ["--side-item-active", "--accent-wash", "패널 활성 면"],
  ["--side-badge-warn-line", "--st-warn", "목표 배지 글자 · 테두리"], ["--chip-part-bg", "--q-part-wash", "주의 칩 면"], ["--chip-bad-fg", "--q-bad", "실패 칩 글자 · 테두리"],
  ["--tooltip-bg", "--surface-2", "툴팁 · 팝오버 면"], ["--focus-ring", "--accent", "포커스 링"]];
const RULES = ["글자 대비 4.5 이상", "선 · 표식 대비 3 이상", "색만으로 뜻을 전하지 않는다(글리프 · 부호 · 글자 함께)", "손익색은 손익에만",
  "유채색 화면당 약 3% 이하", "주의색은 채움 면 금지", "채운 강조 버튼은 화면당 1개"];
const SIGNS = [["kr", "▲ 빨강"], ["global", "▲ 초록"]];
const CVDS = [["", "일반"], ["p", "적색맹"], ["d", "녹색맹"], ["t", "청색맹"], ["g", "회색조"]];
const BAD = "✖︎";

/* ── 색 계산: 토큰을 그 범위에서 풀고(color-mix · rgba 포함) 캔버스에 합성해 불투명 rgb 를 얻는다 ── */
let CX = null;
const ctx = () => {
  if (!CX) { const c = document.createElement("canvas"); c.width = c.height = 1; CX = c.getContext("2d", { willReadFrequently: true }); }
  return CX;
};
function resolveIn(scope, tok) {
  const i = document.createElement("i");
  i.style.color = `var(${tok})`;
  scope.appendChild(i);
  const c = getComputedStyle(i).color;
  i.remove();
  return c;
}
/** 흰 바탕 위에 under → over 순서로 칠한 1px 의 rgb */
function px(under, over) {
  const x = ctx();
  x.clearRect(0, 0, 1, 1);
  x.fillStyle = "#fff"; x.fillRect(0, 0, 1, 1);
  x.fillStyle = under; x.fillRect(0, 0, 1, 1);
  if (over) { x.fillStyle = over; x.fillRect(0, 0, 1, 1); }
  const d = x.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
/** 범위 안 토큰의 불투명 값(그 범위 --surface 위 합성) */
const solid = (scope, tok) => px(hex(px(resolveIn(scope, "--surface"))), resolveIn(scope, tok));
/** fg 토큰을 bg 토큰(그 범위 --surface 위) 위에 올렸을 때의 대비비 */
function contrast(scope, fg, bg) {
  const b = px(hex(px(resolveIn(scope, "--surface"))), resolveIn(scope, bg));
  return ratio(px(hex(b), resolveIn(scope, fg)), b);
}

/** 화면에 그린 [data-cr] · [data-hx] 를 모두 잰다 → { key: 글자 } */
function measure(root) {
  const out = {};
  root.querySelectorAll("[data-cr]").forEach((el) => {
    const [fg, bg, min] = el.dataset.cr.split("|");
    const r = contrast(el.closest(".cm-tk"), fg, bg);
    out[el.dataset.k] = { r, bad: r < Number(min) };
  });
  root.querySelectorAll("[data-hx]").forEach((el) => { out[el.dataset.k] = { hex: hex(solid(el.closest(".cm-tk"), el.dataset.hx)) }; });
  return out;
}

/** 대비비 글자 — 기준 밑이면 '미달' 칩 */
function Cr({ k, fg, bg, min = 4.5, m }) {
  const v = m[k];
  return (
    <span className="cm-cr" data-k={k} data-cr={`${fg}|${bg}|${min}`}>
      {v ? <>{v.r.toFixed(2)}{v.bad && <span className="cm-un">미달</span>}</> : "—"}
    </span>
  );
}
const Hx = ({ k, tok, m }) => <span className="cm-hxv" data-k={k} data-hx={tok}>{m[k]?.hex || "—"}</span>;
const T = (dark, sign, cls = "") => `cm-tk${dark ? " cm-dark" : ""}${sign === "global" ? " cm-global" : ""}${cls ? ` ${cls}` : ""}`;

function Pills({ label, items, value, onPick }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)}>{l}</button>)}
    </div>
  );
}

/* ── r2 표면 · 글자 대비(토큰 줄 × 표면 칸) ── */
function Matrix({ dark, sign, m }) {
  const th = dark ? "d" : "l";
  return (
    <div className={T(dark, sign, "cm-panel")}>
      <h3>{dark ? "다크" : "라이트"}</h3>
      <table className="cm-mx">
        <thead><tr><th scope="col">토큰</th>{SURF.map(([t, n]) => <th key={t} scope="col">{n}</th>)}</tr></thead>
        <tbody>
          {TXT.map(([t, n, min]) => (
            <tr key={t}>
              <th scope="row" className="cm-tok">{t.slice(2)}<small>{n} · {min}</small></th>
              {SURF.map(([s]) => (
                <td key={s}><div className="cm-cell" style={{ background: `var(${s})` }}>
                  {min < 4 ? <span className="cm-ln" style={{ background: `var(${t})` }} aria-hidden="true" /> : <span className="cm-aa" style={{ color: `var(${t})` }} aria-hidden="true">Aa</span>}
                  <Cr k={`mx-${th}-${t}-${s}`} fg={t} bg={s} min={min} m={m} />
                </div></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── r3 손익색 칸 하나(kr · global × 라이트 · 다크) ── */
function PlCell({ dark, sign, cur, m }) {
  const id = `pl-${dark ? "d" : "l"}-${sign}`;
  return (
    <div className={T(dark, sign, `cm-panel cm-pl${cur ? " cm-cur" : ""}`)}>
      <h3>{sign} · {dark ? "다크" : "라이트"}{cur && <span className="cm-kchip">미리보기</span>}</h3>
      <div className="cm-big"><span style={{ color: "var(--rise)" }}><span className="cm-g">▲</span> +3.42%</span><Cr k={`${id}-r`} fg="--rise" bg="--surface" m={m} /></div>
      <div className="cm-big"><span style={{ color: "var(--fall)" }}><span className="cm-g">▼</span> −1.20%</span><Cr k={`${id}-f`} fg="--fall" bg="--surface" m={m} /></div>
      <div className="cm-wsh" style={{ background: "var(--rise-wash)" }} aria-hidden="true" />
      <div className="cm-wsh" style={{ background: "var(--fall-wash)" }} aria-hidden="true" />
    </div>
  );
}

/* ── r3 상태(03 §2-1 글리프 표) ── */
function States({ dark, sign, m }) {
  const id = `st-${dark ? "d" : "l"}`;
  return (
    <div className={T(dark, sign, "cm-panel")}>
      <h3>{dark ? "다크" : "라이트"}</h3>
      <table className="cm-st">
        <tbody>
          <tr><th scope="row">정상</th><td><span className="cm-g" style={{ color: "var(--q-ok)" }}>●</span> <span style={{ color: "var(--q-ok)" }}>이상 없음</span></td><td className="cm-r"><Cr k={`${id}-ok`} fg="--q-ok" bg="--surface" m={m} /></td></tr>
          <tr><th scope="row">주의 · 지연</th><td><span className="cm-stc" style={{ background: "var(--chip-part-bg)", color: "var(--chip-part-fg)" }}><span className="cm-g">◐</span>재산정 2</span></td><td className="cm-r"><Cr k={`${id}-part`} fg="--chip-part-fg" bg="--chip-part-bg" m={m} /></td></tr>
          <tr><th scope="row">실패</th><td><span className="cm-stc" style={{ color: "var(--chip-bad-fg)", boxShadow: "inset 0 0 0 1px var(--chip-bad-line)" }}><span className="cm-g">{BAD}</span>실패 1</span></td><td className="cm-r"><Cr k={`${id}-bad`} fg="--chip-bad-fg" bg="--surface" m={m} /></td></tr>
          <tr><th scope="row">범위 밖</th><td><span className="cm-stc" style={{ color: "var(--side-badge-warn-fg)", boxShadow: "inset 0 0 0 1px var(--side-badge-warn-line)" }}><span className="cm-g">◆</span>2</span></td><td className="cm-r"><Cr k={`${id}-warn`} fg="--st-warn" bg="--surface" m={m} /></td></tr>
        </tbody>
      </table>
    </div>
  );
}

/** 관리 › 색상 `/data/colors` */
export default function Colors() {
  useHeadSub("토큰 · 라이트 · 다크");
  const [sign, setSign] = useState(() => (document.documentElement.dataset.sign === "global" ? "global" : "kr"));
  const [cvd, setCvd] = useState("");
  const [m, setM] = useState({});
  const ref = useRef(null);
  // 그린 뒤 잰다(값은 범위 사본 · 상승색 미리보기에만 달려 있다 — 페이지 테마와 무관)
  useLayoutEffect(() => { if (ref.current && SCOPED) setM(measure(ref.current)); }, [sign]);

  const head = (
    <HeadControls>
      <Pills label="상승색 미리보기" items={SIGNS} value={sign} onPick={setSign} />
      <Pills label="색각 미리보기" items={CVDS} value={cvd} onPick={setCvd} />
    </HeadControls>
  );
  if (!SCOPED) {
    return <>{head}<div className="cl-err" role="alert">토큰 파일 형식이 바뀌어 견본을 그리지 못함 · src/styles/tokens.css 블록 머리 확인</div></>;
  }
  const missing = Object.values(m).filter((v) => v.bad).length;
  return (
    <>
      {head}
      <style>{SCOPED}</style>
      {/* 색각 미리보기 — Machado 2009 심도 1.0 행렬(선형 RGB). 근사이고 판정에는 쓰지 않는다(판정은 tools/color-audit.mjs) */}
      <svg className="cm-defs" aria-hidden="true" focusable="false">
        <filter id="cm-cvd-p" colorInterpolationFilters="linearRGB"><feColorMatrix type="matrix" values="0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0" /></filter>
        <filter id="cm-cvd-d" colorInterpolationFilters="linearRGB"><feColorMatrix type="matrix" values="0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0" /></filter>
        <filter id="cm-cvd-t" colorInterpolationFilters="linearRGB"><feColorMatrix type="matrix" values="1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0" /></filter>
        <filter id="cm-cvd-g"><feColorMatrix type="saturate" values="0" /></filter>
      </svg>
      <div className="cm-grid" ref={ref} style={cvd ? { filter: `url(#cm-cvd-${cvd})` } : undefined}>
        <section className="cm-card c1-12" aria-labelledby="cm-r1-h">
          <div className="cm-ch"><h2 id="cm-r1-h">가독성 기준</h2><span className="cm-sub">03 §1-1 · §1-8 · §1-9 · §1-11</span></div>
          <ul className="cm-rules">{RULES.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>

        <section className="cm-card c1-12" aria-labelledby="cm-r2-h">
          <div className="cm-ch"><h2 id="cm-r2-h">표면 · 글자 대비</h2>
            <span className="cm-sub">토큰 줄 × 표면 칸 · 숫자는 대비비 · 기준 밑은 미달{missing ? ` · 미달 ${missing}` : ""}</span></div>
          <div className="cm-two"><Matrix sign={sign} m={m} /><Matrix dark sign={sign} m={m} /></div>
        </section>

        <section className="cm-card c1-6" aria-labelledby="cm-r3a-h">
          <div className="cm-ch"><h2 id="cm-r3a-h">손익색 · kr / global</h2><span className="cm-sub">상승 · 하락 · 옅은 면</span></div>
          <div className="cm-two">
            {["kr", "global"].flatMap((sg) => [false, true].map((dk) => <PlCell key={`${sg}${dk}`} dark={dk} sign={sg} cur={sg === sign} m={m} />))}
          </div>
        </section>
        <section className="cm-card c7-12" aria-labelledby="cm-r3b-h">
          <div className="cm-ch"><h2 id="cm-r3b-h">상태</h2><span className="cm-sub">글리프 + 글자 + 색 · 손익색과 별개</span></div>
          <div className="cm-two"><States sign={sign} m={m} /><States dark sign={sign} m={m} /></div>
        </section>

        <section className="cm-card c1-12" aria-labelledby="cm-r4-h">
          <div className="cm-ch"><h2 id="cm-r4-h">범주 · 계좌 묶음 · 유동성 · 흐름 그룹</h2><span className="cm-sub">칸 왼쪽 라이트 · 오른쪽 다크 · 글자는 그 색 위 글자 토큰</span></div>
          <div className="cm-pal">
            {PAL.map(([gn, toks, on]) => (
              <div key={gn} className="cm-pal-row">
                <span className="cm-gn">{gn}</span>
                <div className="cm-tiles">
                  {toks.map((t) => (
                    <div key={t} className="cm-tile">
                      <div className="cm-tw">
                        {[false, true].map((dk) => (
                          <div key={String(dk)} className={T(dk, sign)} style={{ background: `var(${t})`, color: on(t) ? `var(${on(t)})` : undefined }}>
                            {on(t) ? "가 12" : ""}
                          </div>
                        ))}
                      </div>
                      <div className="cm-tn">{t.slice(2)}
                        <span className="cm-hx2"><span className={T(false, sign)}><Hx k={`pal-l${t}`} tok={t} m={m} /></span> · <span className={T(true, sign)}><Hx k={`pal-d${t}`} tok={t} m={m} /></span></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="cm-card c1-12" aria-labelledby="cm-r5-h">
          <div className="cm-ch"><h2 id="cm-r5-h">차트 · 셸 토큰</h2><span className="cm-sub">이름 → 참조 → 실제 값</span></div>
          <table className="cm-comp">
            <thead><tr><th scope="col">토큰</th><th scope="col">참조</th><th scope="col">라이트</th><th scope="col">다크</th><th scope="col">쓰임</th></tr></thead>
            <tbody>
              {COMP.map(([t, r, use]) => (
                <tr key={t}>
                  <th scope="row"><code>{t}</code></th>
                  <td className="cm-ref">{r}</td>
                  {[false, true].map((dk) => (
                    <td key={String(dk)}><span className={T(dk, sign, "cm-hx")}><i style={{ background: `var(${t})` }} aria-hidden="true" /><Hx k={`comp-${dk ? "d" : "l"}${t}`} tok={t} m={m} /></span></td>
                  ))}
                  <td className="cm-use">{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
