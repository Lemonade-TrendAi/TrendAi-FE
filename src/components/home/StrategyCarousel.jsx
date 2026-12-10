import { useEffect, useRef, useState } from "react";
import useReveal from "@/hooks/useReveal";
import domesticImg from "@/assets/delivery/domestic.png";
import airImg from "@/assets/delivery/air.png";
import seaImg from "@/assets/delivery/sea.png";

// 애플TV 배너처럼 가운데 카드가 크게 보이고 양옆 카드가 살짝 보이는 캐러셀.
// 5초마다 자동으로 넘어가고, 점/옆 카드 클릭으로 이동, 오른쪽 아래 버튼으로 일시정지.
// 카드 내용은 아래 SLIDES만 고치면 된다. (소개용 — 실제 수치 없음. AI 판매 전략 기능은 꺼져 있어 슬라이드에 넣지 않는다)
const INTERVAL = 5000;
const GAP = 16; // 카드 간격(px)
// 카드 너비: 화면의 80%, 최대 1100px. 남는 양옆 공간은 이웃 카드가 채워서 흰 빈칸이 없다.
const SLIDE_W = "min(1100px, 80vw)";

function Pill({ color, children }) {
  return (
    <span className="rounded-full px-4 py-2 text-sm font-bold text-white" style={{ background: color }}>
      {children}
    </span>
  );
}

const SLIDES = [
  {
    tag: "추천 공급 방식",
    title: "국내 → 해운 → 항공,\n순서대로 추천해요",
    desc: "수요가 남아 있을 때 도착하는 방식 중 가장 저렴한 것(국내 → 해운 → 항공)을 제안해요.",
    bg: "linear-gradient(135deg, #f5f5f5, #e2e2e2)",
    dark: false,
    visual: (
      <div className="flex items-end gap-3">
        <img src={domesticImg} alt="" className="w-[34%] object-contain" />
        <img src={seaImg} alt="" className="w-[30%] object-contain" />
        <img src={airImg} alt="" className="w-[30%] object-contain" />
      </div>
    ),
  },
  {
    tag: "발주 판정",
    title: "발주해도 되는지\n판정해 드려요",
    desc: "공급 방식별로 도착할 때쯤의 수요를 예측해서 가능·위험·늦음으로 알려줘요.",
    bg: "linear-gradient(135deg, #2a2a2a, #111111)",
    dark: true,
    visual: (
      <div className="flex flex-col items-start gap-3">
        <Pill color="#2f9e63">가능</Pill>
        <Pill color="#e0a21b">위험</Pill>
        <Pill color="#e5484d">늦음</Pill>
      </div>
    ),
  },
  {
    tag: "오늘 뜨는 상품",
    title: "오늘 뜨는 상품을\n매일 찾아드려요",
    desc: "유튜브 상품 영상에서 새로 반응이 오른 후보를 순위로 보여주고, 왜 뜨는지 근거도 함께 알려줘요.",
    bg: "linear-gradient(135deg, #ededed, #d6d6d6)",
    dark: false,
    visual: (
      <div className="flex w-full flex-col gap-3">
        {[
          ["1", "w-[85%]", "#111111"],
          ["2", "w-[65%]", "#555555"],
          ["3", "w-[45%]", "#999999"],
        ].map(([n, w, c]) => (
          <div key={n} className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#111111] text-sm font-bold text-white">{n}</span>
            <div className={`h-9 rounded-full ${w}`} style={{ background: c }} />
          </div>
        ))}
      </div>
    ),
  },
  {
    tag: "판단 근거",
    title: "왜 그렇게 판단했는지\n근거까지 함께",
    desc: "유튜브·검색·쇼핑 채널의 신호와 수요 예측을 모아, 판단 이유를 쉬운 말로 풀어 줘요.",
    bg: "linear-gradient(135deg, #f5f5f5, #dcdcdc)",
    dark: false,
    visual: (
      <div className="flex w-full flex-col gap-3">
        {[
          ["#111111", "w-[85%]"],
          ["#666666", "w-[65%]"],
          ["#aaaaaa", "w-[75%]"],
        ].map(([c, w], i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: c }} />
            <div className={`h-3 rounded-full bg-white/80 ${w}`} />
          </div>
        ))}
      </div>
    ),
  },
];

// 카드를 두 줄로 이어 붙여(총 8칸) 원형으로 돌린다.
// 이렇게 하면 화면 밖(±4칸)에서만 끝↔처음 이동이 일어나서, 양옆 카드가 갑자기 사라지거나 튀어나오지 않는다.
const COUNT = SLIDES.length;
const TRACK = [...SLIDES, ...SLIDES];
const N = TRACK.length;

// 현재 위치(pos) 기준으로 i번째 칸의 상대 위치: 가운데 0, 오른쪽 +1, 왼쪽 -1 ...
function circularOffset(i, pos) {
  const d = (((i - pos) % N) + N) % N;
  return d > N / 2 ? d - N : d;
}

export default function StrategyCarousel() {
  const [ref, shown] = useReveal(0.3);
  // pos는 계속 늘어나기만 하는 값(앞으로 갈 때마다 +1). 점 표시는 pos % 카드 수.
  const [pos, setPos] = useState(0);
  const prevPos = useRef(0);
  useEffect(() => {
    prevPos.current = pos;
  }, [pos]);
  const [playing, setPlaying] = useState(true);
  const touchX = useRef(null);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const auto = shown && playing && !reduced;
  const current = pos % COUNT;

  // 자동 넘김: 화면에 보이고 재생 중일 때만
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setPos((p) => p + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [auto, pos]);

  // 목표 카드(0~COUNT-1)로 가장 가까운 방향으로 이동
  const goTo = (target) => {
    setPos((p) => {
      let delta = (((target - p) % COUNT) + COUNT) % COUNT;
      if (delta > COUNT / 2) delta -= COUNT;
      return p + delta;
    });
  };

  // 터치 스와이프: 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전
  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) setPos((p) => p + (dx < 0 ? 1 : -1));
  };

  return (
    <div ref={ref}>
      {/* 가운데 960px 컨테이너를 벗어나 화면 전체 너비로 펼친다 */}
      <div className="relative left-1/2 w-screen -translate-x-1/2">
        <div
          className="relative h-[400px] overflow-hidden transition-all duration-700 ease-out"
          style={{ opacity: shown ? 1 : 0, transform: shown ? "translateY(0)" : "translateY(40px)" }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {TRACK.map((s, i) => {
            const off = circularOffset(i, pos);
            const prevOff = circularOffset(i, prevPos.current);
            const active = off === 0;
            // 반대쪽 끝으로 넘어가는 칸(화면 밖)은 애니메이션 없이 바로 이동
            const jump = Math.abs(off - prevOff) > N / 2;
            return (
              <div
                key={i}
                onClick={active ? undefined : () => goTo(i % COUNT)}
                role={active ? undefined : "button"}
                aria-hidden={Math.abs(off) > 1 ? true : undefined}
                aria-label={active ? undefined : `${s.tag} 카드로 이동`}
                // left/opacity만 애니메이션(창 크기를 바꿀 때 카드가 늦게 따라오지 않게)
                className={`absolute top-0 flex h-full flex-col justify-between gap-6 overflow-hidden rounded-3xl p-8 text-left transition-[left,opacity] duration-700 ease-in-out select-none md:flex-row md:items-center md:p-12 ${
                  active ? "opacity-100" : "cursor-pointer opacity-50"
                }`}
                style={{
                  width: SLIDE_W,
                  left: `calc(50% - ${SLIDE_W} / 2 + ${off} * (${SLIDE_W} + ${GAP}px))`,
                  transition: jump ? "none" : undefined,
                  background: s.bg,
                  color: s.dark ? "#ffffff" : "#111111",
                }}
              >
                <div className="md:w-[55%]">
                  <p className="text-sm font-bold opacity-70">{s.tag}</p>
                  <h3 className="mt-3 text-[28px] leading-[1.3] font-bold whitespace-pre-line md:text-[34px]">
                    {s.title}
                  </h3>
                  <p className="mt-4 text-base leading-normal opacity-80">{s.desc}</p>
                </div>
                <div className="flex items-center md:w-[38%]">{s.visual}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 점 표시(현재 카드는 길쭉한 알약 + 진행 바) + 일시정지 버튼 */}
      <div className="relative mt-6 flex items-center justify-center">
        <div className="flex items-center gap-3">
          {SLIDES.map((s, i) => (
            <button
              key={s.tag}
              type="button"
              aria-label={`${i + 1}번째 카드 보기`}
              onClick={() => goTo(i)}
              className={`relative h-2 overflow-hidden rounded-full bg-ink-7 transition-all duration-500 ${
                i === current ? "w-14" : "w-2"
              }`}
            >
              {i === current && (
                <span
                  key={`${pos}-${auto}`}
                  className="absolute inset-y-0 left-0 rounded-full bg-ink-3"
                  style={
                    auto ? { animation: `dot-progress ${INTERVAL}ms linear forwards` } : { width: "100%" }
                  }
                />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "자동 넘김 일시정지" : "자동 넘김 재생"}
          className="absolute right-0 flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink-3 hover:bg-border"
        >
          {playing ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
              <rect x="2" y="1" width="3" height="10" rx="1" />
              <rect x="7" y="1" width="3" height="10" rx="1" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
              <path d="M3 1.5v9l7.5-4.5z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
