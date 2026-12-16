/*
 * 카드 상태 변형(02 §2.8 '상태 블록' · §3.4, 03 §5-3 상태 문구, 04 §4).
 * 상태는 카드 단위다. 카드 머리는 화면이 그리고, 이 부품은 머리 아래 본문 자리만 채운다.
 * 높이 h 를 주면 본문 높이를 그 값으로 고정한다(G9 스켈레톤 높이 = 최종 높이).
 *
 *   로딩   <Skeleton h={260} />            — 12px 줄무늬. 가변 카드는 rows={3}(머리 + 3행)
 *   오류   <CardError what="등락" q={q} h={260} /> — `대상 불러오기 실패` + 코드 · 요청 ID + [다시 시도]. 자동 재시도 없음
 *   빈     <EmptyState …/>(parts.jsx)        — `대상 없음` + 행위 버튼 1개
 *   준비 중 <Pending /> · <PendingFig />     — `집계 준비 중`(muted, 버튼 없음). 빈 상태 · 오류와 섞지 않는다
 */
import "./vz.css";

/** 스켈레톤 — h = 본문 높이(px). rows 를 주면 그 줄 수만(가변 카드: 3). 줄 12 · 간격 12 · 반경 4 */
export function Skeleton({ h, rows, className = "" }) {
  const n = rows ?? Math.max(1, Math.floor(((h || 120) + 12) / 24));
  return (
    <div className={`vz-skel ${className}`} style={h ? { height: h } : undefined} role="status" aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: n }, (_, i) => <i key={i} style={{ width: i === n - 1 && n > 1 ? "62%" : undefined }} />)}
    </div>
  );
}

/** ApiError → `서버 응답 503 · 요청 ID req_…`. 상태 코드가 없으면(네트워크) 요청 ID 만, 둘 다 없으면 null */
export function errorCode(error) {
  if (!error) return null;
  const parts = [];
  if (error.status) parts.push(`서버 응답 ${error.status}`);
  if (error.requestId) parts.push(`요청 ID ${error.requestId}`);
  return parts.length ? parts.join(" · ") : null;
}

/**
 * 카드 오류 블록 — 본문 자리에 1px 점선 상자. what = 대상 명사(`등락`, `시세`).
 * q = 실패한 react-query 결과(q.error · q.refetch), 또는 error + onRetry 를 직접 준다.
 */
export function CardError({ what = "데이터", q, error = q?.error, onRetry = q?.refetch, h, className = "" }) {
  const code = errorCode(error);
  return (
    <div className={`vz-err ${className}`} style={h ? { height: h } : undefined} role="alert">
      <b>{what} 불러오기 실패</b>
      {code && <span className="vz-err-id cl-num">{code}</span>}
      {onRetry && <button type="button" className="cl-btn-ghost" onClick={() => onRetry()}>다시 시도</button>}
    </div>
  );
}

/** 준비 중(행 · 칸 안 한 줄) — 서버 집계 전. 숫자 · 부호 · 버튼 없음 */
export function Pending({ className = "" }) {
  return <span className={`vz-pending ${className}`}>집계 준비 중</span>;
}

/** 준비 중(지표 칸) — 값 자리 `—` + 아래 줄 `집계 준비 중`. 칸 높이는 부모가 지킨다 */
export function PendingFig({ className = "" }) {
  return (
    <span className={`vz-pending-fig ${className}`}>
      <b className="cl-num" aria-hidden="true">—</b>
      <Pending />
    </span>
  );
}
