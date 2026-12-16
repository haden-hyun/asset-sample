// 구현 화면용 배치 QA 프로브. page.mjs --qa 가 페이지에 넣어 실행한다(시안의 ?qa 중 화면 공통 항목만).
// 입력: CARDS = 카드 선택자. 출력: 시안 ?qa 와 같은 꼴의 줄 목록, 끝 줄 `RESULT fail=n`.
(CARDS) => {
  const out = [], R = (e) => e.getBoundingClientRect();
  const inside = (a, b, t = 0.5) => a.left >= b.left - t && a.right <= b.right + t && a.top >= b.top - t && a.bottom <= b.bottom + t;
  const de = document.documentElement;
  out.push(`viewport ${innerWidth}x${innerHeight} docW=${de.scrollWidth} docH=${de.scrollHeight} cards=${CARDS}`);
  let bad = 0;
  if (de.scrollWidth > innerWidth) { bad++; out.push("FAIL 가로 넘침"); }
  document.querySelectorAll(CARDS).forEach((c) => {
    const r = R(c), name = c.getAttribute("aria-label") || c.querySelector("h2,h3")?.textContent.trim() || c.id || c.className;
    out.push(`card ${name.slice(0, 24)} x=${Math.round(r.left)} y=${Math.round(r.top + scrollY)} w=${Math.round(r.width)} h=${Math.round(r.height)}`);
    if (getComputedStyle(c).overflowY !== "visible" && c.scrollHeight > c.clientHeight + 1) { bad++; out.push(`  FAIL 세로 넘침 ${c.scrollHeight}>${c.clientHeight}`); }
    c.querySelectorAll("*").forEach((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      if (e.closest("[hidden],.sr,.sr-only,.cl-sr")) return;
      const er = R(e); if (!er.width) return;
      if (!inside(er, r)) { bad++; out.push(`  FAIL 카드 밖 '${e.textContent.trim().slice(0, 20)}'`); }
      const cs = getComputedStyle(e);
      // nowrap 글자가 자기 칸을 넘는데 말줄임도 숨김도 없으면 옆 칸 침범
      if (!e.closest("svg") && e.scrollWidth > e.clientWidth + 1 && cs.whiteSpace === "nowrap" && cs.overflow === "visible" && cs.display !== "inline") { bad++; out.push(`  FAIL 글자 넘침 '${e.textContent.trim().slice(0, 20)}' ${e.scrollWidth}>${e.clientWidth}`); }
      else if (cs.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1) out.push(`  note 말줄임 '${e.textContent.trim().slice(0, 24)}'`);
    });
  });
  out.push(`RESULT fail=${bad}`);
  return out.join("\n");
}
