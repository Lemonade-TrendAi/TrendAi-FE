import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import useReveal from "@/hooks/useReveal";
import Card from "@/components/common/Card";

// 영상에서 뽑은 공급 제약 표시. 확정이 아니라 "확인 필요"로만 보여 준다.
export const FLAG_LABEL = {
  battery: "배터리",
  liquid: "액체",
  fresh: "신선·냉장",
  brandOnly: "특정 브랜드 위주",
};
export const STATUS_LABEL = { RISING_NEW: "새로 오르는 중", RISING_SEASONAL: "시즌 상승", WARMING: "오를 조짐" };
export const RELATION_LABEL = { INGREDIENT: "재료", PART: "부품", TOOL: "도구", COMPANION: "같이 쓰는 상품" };

// 오른쪽 미니 차트: 최근 7일 확산 채널을 "급등한 채널"과 "그 밖에 확산 중인 채널"로 나눈 도넛 그래프.
//  - 확산 채널(channels7d) = 급등 채널(surgeChannels7d) + 그 밖의 채널 이라서 한 원으로 나눌 수 있다.
//  - 도넛은 정사각형 픽셀 크기(DONUT)로 고정한 별도 SVG라서 부모 칸이 어떻게 늘고 줄어도 찌그러지지 않는다.
//  - 안내선·이름표는 같은 칸 위에 겹친 다른 SVG(오버레이)에 그려서 도넛 모양과 상관없이 정렬한다.
//  - 화면에 보이면(useReveal, 한 번만) 진행률(progress)이 1.2초 동안 0→1로 올라가며 12시 방향에서 시계 방향으로 펼쳐진다.
//    이름표·안내선은 원이 70% 이상 그려지면 서서히 나타난다. 쇼핑 클릭 증가 배수는 아래 글자로만 보여 준다.
const PIE_COLORS = { surge: "#ea580c", rest: "#2563eb" };
const BOX_W = 380; // 차트 칸 크기(px). 도넛과 오버레이가 같은 칸을 쓴다
const PAD = 10; // 도넛 위·아래 기본 여백(px)
const EXTRA_TOP = 68; // 12시 부근 이름표(안내선 16 + 글자 3줄 42 + 여유)가 있을 때 위에 더 확보하는 여백
const EXTRA_BOTTOM = 68; // 6시 부근 이름표(안내선 22 + 글자 3줄 42 + 여유)가 있을 때 아래에 더 확보하는 여백
const DONUT = 190; // 도넛 SVG 한 변(px, 정사각형)
const MID = DONUT / 2;
const W = 30; // 도넛 두께
const R = MID - W / 2 - 2; // 도넛 선 중심 반지름
const OUTER = R + W / 2;

// 조각: 12시 방향부터 시계 방향으로 (급등 → 그 밖). 개수가 0인 조각은 뺀다
// 각 조각의 한가운데 각도와, 이름표가 놓일 방향(zone: 위 top / 아래 bottom / 옆 side)을 구한다
function buildParts(channels, surge) {
  let acc = 0;
  return [
    { key: "surge", label: "급등 채널", count: surge, color: PIE_COLORS.surge },
    { key: "rest", label: "확산 중", count: channels - surge, color: PIE_COLORS.rest },
  ]
    .filter((s) => s.count > 0)
    .map((s) => {
      const pct = (s.count / channels) * 100;
      // 조각 한가운데 각도(12시 기준, 시계 방향). 조각이 하나(100%)뿐이면 이름표를 원 오른쪽(3시)에 둔다
      const mid = pct >= 100 ? Math.PI / 2 : ((acc + pct / 2) / 100) * 2 * Math.PI;
      const dx = Math.sin(mid);
      const dy = -Math.cos(mid);
      const zone = dy > 0.75 ? "bottom" : dy < -0.85 ? "top" : "side";
      const part = { ...s, pct, start: acc, dx, dy, zone, right: dx >= 0 };
      acc += pct;
      return part;
    });
}

// 위·아래 이름표 때문에 더 필요한 여백: 위·아래 똑같이 맞춰서 도넛이 칸 세로 한가운데에 오게 한다
const extraOf = (parts) => Math.max(parts.some((p) => p.zone === "top") ? EXTRA_TOP : 0, parts.some((p) => p.zone === "bottom") ? EXTRA_BOTTOM : 0);

// 차트 칸의 전체 높이(px). 카드가 이보다 낮으면 위·아래 글자가 카드 밖으로 넘어가서, 카드 쪽에서 이 높이만큼 확보한다. 차트가 없으면 0
export function signalBoxHeight(item) {
  const channels = item.channels7d ?? 0;
  if (channels <= 0) return 0;
  const surge = Math.min(item.surgeChannels7d ?? 0, channels);
  return PAD * 2 + DONUT + extraOf(buildParts(channels, surge)) * 2;
}

export function SignalChart({ item, showRise = true }) {
  const [ref, shown] = useReveal(0.3); // 화면에 보일 때 한 번 true가 된다 (모션 줄이기 설정이면 바로 true)
  // 진행률 0 → 1: 화면에 보이는 순간부터 1.2초 동안 ease-out으로 올라간다. 도넛은 미리 그려 두되 progress 0일 땐 비어 있다.
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!shown) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    const DURATION = 1200;
    let raf;
    let t0;
    const tick = (now) => {
      t0 ??= now;
      const x = Math.min(1, (now - t0) / DURATION);
      setProgress(1 - Math.pow(1 - x, 3)); // easeOutCubic
      if (x < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shown]);
  const channels = item.channels7d ?? 0;
  const surge = Math.min(item.surgeChannels7d ?? 0, channels);
  const rise = item.riseX;

  const parts = buildParts(channels, surge);

  // 2단계: 이름표가 위·아래로 나가는 조각이 있으면 칸을 그만큼 키우고, 그 기준으로 안내선 좌표를 계산한다
  //    위·아래 여백은 항상 똑같이 맞춘다 (둘 중 더 필요한 쪽에 맞춰서 양쪽 같은 크기로) → 도넛이 칸 세로 한가운데에 온다
  const extra = extraOf(parts);
  const topPad = PAD + extra;
  const boxH = topPad + DONUT + PAD + extra;
  const cx = BOX_W / 2;
  const cy = topPad + MID; // 도넛 중심 (칸 좌표)
  const showPct = parts.length > 1; // 조각이 하나뿐이면 "(100%)"는 빼고 이름과 개수만 보여 준다
  const slices = parts.map((s) => {
    // 시작점: 도넛 바깥 테두리에서 1px 안쪽 (색에 딱 붙어서 출발)
    const p1 = [cx + s.dx * (OUTER - 1), cy + s.dy * (OUTER - 1)];
    // 꺾이는 점: 옆·위는 바깥 16px, 아래는 이름표가 원과 안 겹치게 22px
    const gap = s.zone === "bottom" ? 22 : 16;
    const p2 = [cx + s.dx * (OUTER + gap), cy + s.dy * (OUTER + gap)];
    const p3 = s.zone === "bottom" ? p2 : [p2[0] + (s.right ? 16 : -16), p2[1]];
    const lines = [
      { text: s.label, size: 10.5, weight: 400, fill: "#4b4b4f" },
      { text: `${s.count}개`, size: 13, weight: 700, fill: "#111111" },
      ...(showPct ? [{ text: `(${Math.round(s.pct)}%)`, size: 10.5, weight: 400, fill: "#4b4b4f" }] : []),
    ];
    // 글자 위치: 옆은 선 끝 높이에 세로 가운데, 위는 선 끝 위쪽으로, 아래는 선 끝 아래쪽으로 쌓는다 (한 줄 14px)
    const n = lines.length;
    const baseY = (i) =>
      s.zone === "side" ? p3[1] + (i - (n - 1) / 2) * 14 + 4 : s.zone === "top" ? p3[1] - 5 - (n - 1 - i) * 14 : p3[1] + 14 + i * 14;
    const textX = s.zone === "bottom" ? p3[0] : p3[0] + (s.right ? 4 : -4);
    const anchor = s.zone === "bottom" ? "middle" : s.right ? "start" : "end";
    return { ...s, p1, p2, p3, lines, baseY, textX, anchor };
  });

  return (
    <aside ref={ref} className="flex w-full flex-col items-center gap-2 px-1" aria-label="반응 요약">
      {channels > 0 ? (
        <div className="relative shrink-0" style={{ width: BOX_W, height: boxH, maxWidth: "100%" }} role="img" aria-label={`확산 채널 ${channels}개 중 급등 ${surge}개`}>
          {/* 1층: 정사각형 도넛 (크기 고정) */}
          <svg
            width={DONUT}
            height={DONUT}
            viewBox={`0 0 ${DONUT} ${DONUT}`}
            className="absolute left-1/2 aspect-square shrink-0 -translate-x-1/2"
            style={{ top: topPad }}
          >
            {/* 12시 방향(-90도 회전)에서 시작해 시계 방향으로, progress만큼만 그린다 */}
            {slices.map((s) => {
              const visible = Math.max(0, Math.min(s.pct, progress * 100 - s.start)); // 이 조각에서 지금 그려진 길이(%)
              return (
                <circle
                  key={s.key}
                  cx={MID}
                  cy={MID}
                  r={R}
                  pathLength="100"
                  fill="none"
                  stroke={s.color}
                  strokeWidth={W}
                  strokeDasharray={`${visible} ${100 - visible}`}
                  strokeDashoffset={-s.start}
                  transform={`rotate(-90 ${MID} ${MID})`}
                />
              );
            })}
            {/* 가운데: 전체 확산 채널 수 */}
            <text x={MID} y={MID - 2} textAnchor="middle" fontSize="11" fill="#8a8a8e">
              확산 채널
            </text>
            <text x={MID} y={MID + 17} textAnchor="middle" fontSize="18" fontWeight="700" fill="#111111">
              {channels}개
            </text>
          </svg>

          {/* 2층: 안내선 + 이름·개수·비율 (도넛과 따로 겹쳐 둔 오버레이) */}
          <svg
            width={BOX_W}
            height={boxH}
            viewBox={`0 0 ${BOX_W} ${boxH}`}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            {slices.map((s) => (
              <g key={`${s.key}-label`} className={`transition-opacity duration-500 ${progress >= 0.7 ? "opacity-100" : "opacity-0"}`}>
                <polyline
                  points={`${s.p1[0]},${s.p1[1]} ${s.p2[0]},${s.p2[1]} ${s.p3[0]},${s.p3[1]}`}
                  fill="none"
                  stroke="#4b4b4f"
                  strokeWidth="1"
                />
                {s.lines.map((line, i) => (
                  <text key={i} x={s.textX} y={s.baseY(i)} textAnchor={s.anchor} fontSize={line.size} fontWeight={line.weight} fill={line.fill}>
                    {line.text}
                  </text>
                ))}
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <p className="py-8 text-sm text-ink-5">확산 채널 정보가 아직 없어요.</p>
      )}
      {showRise && rise != null && (
        <p className="flex items-center gap-1.5 text-xs text-ink-5">
          <span className="size-2 rounded-full" style={{ background: "#16a34a" }} />
          쇼핑 클릭 증가 <span className="font-bold text-ink-2">{rise}배</span>
        </p>
      )}
    </aside>
  );
}

// 썸네일: 시즌 상품(keywordId가 있는 상품)은 상세 화면의 "조회 속도가 빠른 신규 리뷰 영상"(급상승 영상 TOP3)을 쓴다.
// 그 영상을 못 불러오거나 시즌 상품이 아니면 피드가 준 영상(item.videos)을 쓴다.
function useRisingVideos(item) {
  const [videos, setVideos] = useState(null);
  useEffect(() => {
    if (item.keywordId == null) return;
    let alive = true;
    api
      .getVideos(item.keywordId)
      .then((d) => alive && setVideos((d?.videos ?? []).slice(0, 3)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [item.keywordId]);
  return videos?.length ? videos : (item.videos ?? []).slice(0, 3);
}

// 오늘 뜨는 상품 카드 한 장. 피드 상품은 keywordId가 없어서(V3 이후 추가 예정) 있을 때만 상세 분석 링크를 보여 준다.
export default function FeedCard({ item }) {
  const videos = useRisingVideos(item);
  const related = item.related ?? [];

  const chart = <SignalChart item={item} showRise={false} />;

  return (
    <Card className="rounded-2xl! p-[23px] transition-shadow duration-300 hover:shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
      {/* 윗부분(순위·이름·설명·영상·원 그래프). 원 그래프는 이 칸 안에서만 세로 가운데에 놓는다 → 아래 "연관 상품" 구분선과 겹치지 않고,
          칸 높이를 그래프 높이 이상으로 확보해서 위·아래 글자가 카드 밖으로 넘어가지 않는다 */}
      <div className="relative lg:min-h-(--chart-h)" style={{ "--chart-h": `${signalBoxHeight(item)}px` }}>
      {/* 맨 윗줄: 순위 + 이름 + 태그, 오른쪽 끝에 "분석 보기" */}
      <div className="flex items-start gap-4">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-full text-base font-extrabold tabular-nums ${item.rank <= 3 ? "bg-ink-1 text-white shadow-md" : "bg-surface-soft text-ink-3 ring-1 ring-border"}`}>
          {item.rank}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl leading-[1.35] font-bold tracking-[-0.01em] text-ink-1">{item.name}</h2>
            {item.kind && <span className="rounded-full bg-surface-soft px-3 py-1 text-xs font-medium text-ink-4 ring-1 ring-border">{item.kind}</span>}
          </div>
        </div>
        {/* 시즌 상품(keywordId 있음)은 판정이 있는 상세로, 그 밖의 피드 상품은 피드 상품 상세로 */}
        {(item.keywordId != null || item.productKey) && (
          <Link
            to={item.keywordId != null ? `/detail/${item.keywordId}` : `/feed/${encodeURIComponent(item.productKey)}`}
            className="inline-flex h-10 shrink-0 items-center rounded-full bg-ink-1 px-5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
          >
            분석 보기 →
          </Link>
        )}
      </div>

      {item.whyText && <p className="mt-4 border-l-[3px] border-ink-6 pl-4 text-[15px] leading-[1.7] break-keep text-ink-2 lg:max-w-[calc(100%-650px)]">{item.whyText}</p>}

      {/* 영상 썸네일(왼쪽) + 최근 7일 반응 원 그래프(오른쪽)를 한 줄로. 영상이 없으면 그래프만 오른쪽에 둔다 */}
      <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-start md:gap-12">
        {videos.length > 0 && (
          <div className="flex min-w-0 flex-wrap gap-4 lg:max-w-[calc(100%-650px)]">
            {videos.map((v) => (
              <a
                key={v.videoId}
                href={`https://www.youtube.com/watch?v=${v.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group block w-full transition-transform duration-200 hover:-translate-y-1 sm:w-[240px]"
              >
                <div className="relative overflow-hidden rounded-xl bg-track shadow-none transition-shadow duration-200 group-hover:shadow-lg">
                  <img
                    src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* 마우스를 올리면 어두워지면서 재생 아이콘이 나타남 */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/30">
                    <span className="flex h-12 w-12 scale-75 items-center justify-center rounded-full bg-white/90 text-lg text-black opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
                      ▶
                    </span>
                  </div>
                </div>
                <span className="mt-1.5 block truncate text-[13px] text-ink-4 transition-colors group-hover:text-ink-1">{v.title ?? "영상 보기"}</span>
              </a>
            ))}
          </div>
        )}
        {/* 큰 화면에서는 카드 오른쪽에 세로 가운데로 놓는다 → 도넛 위·아래 빈칸이 같다 */}
        <div className={`w-full shrink-0 self-start md:w-[380px] lg:absolute lg:inset-y-0 lg:right-[223px] lg:flex lg:items-center lg:self-stretch ${videos.length === 0 ? "md:ml-auto" : ""}`}>{chart}</div>
      </div>
      </div>

      {related.length > 0 && (
        <div className="mt-4 border-t border-divider pt-3">
          <p className="text-sm font-bold text-ink-3">같이 오르는 연관 상품</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {related.map((r) => (
              <li key={r.key} className="text-[13px] leading-[1.5] text-ink-2">
                <span className="font-bold">{r.name}</span>
                <span className="text-ink-5">
                  {[STATUS_LABEL[r.naverStatus], RELATION_LABEL[r.relation], r.riseX != null && `${r.riseX}배`]
                    .filter(Boolean)
                    .map((x) => ` · ${x}`)
                    .join("")}
                </span>
                {r.note && <span className="block text-xs text-ink-5">{r.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
