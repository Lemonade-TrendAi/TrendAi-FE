import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SearchInput from "@/components/common/SearchInput";
import SearchChoices from "@/components/common/SearchChoices";
import ErrorStateCard from "@/components/ErrorStateCard";
import useProductSearch from "@/hooks/useProductSearch";
import { PRODUCT_IMAGES } from "@/constants/productImages";
import useReveal from "@/hooks/useReveal";

const PLACEHOLDER = "예: 배터리 손선풍기를 1688에서 구매하고 싶어";

// 눌러서 바로 채워 볼 수 있는 예시 문장
// tag: 어떤 식으로 물어볼 수 있는지 보여 주는 작은 분류 이름
const EXAMPLES = [
  { tag: "발주 시점", text: "핫팩 지금 발주해도 될까?" },
  { tag: "해운으로", text: "USB 미니 가습기를 해운으로 구매하고 싶어" },
  { tag: "항공으로", text: "수면양말 항공으로 들여오고 싶어" },
];

// 이용 순서 3단계 (노션·리니어 같은 서비스 첫 화면의 "이렇게 쓰세요" 줄)
const STEPS = [
  { title: "문장으로 질문", desc: "상품과 공급 방식을 편하게 적어요" },
  { title: "수요 곡선 분석", desc: "앞으로 56일의 수요를 예측해요" },
  { title: "발주 판정 확인", desc: "가능·위험·늦음과 마감일을 알려요" },
];

// 글자를 한 글자씩 타자 치듯 나타내는 제목. 자리는 처음부터 잡아 두고(투명), 글자만 순서대로 보이게 해서 화면이 흔들리지 않는다.
// 글자마다 간격을 조금씩 달리해(30~60ms) 기계처럼 딱딱하지 않게 하고, 글자는 살짝 떠오르며 부드럽게 나타난다.
// "움직임 줄이기"를 켠 사용자에게는 처음부터 전부 보여준다.
const START_DELAY = 250;
const stepDelay = (i) => 30 + ((i * 37) % 30); // 글자 순서마다 정해진 불규칙 간격(렌더마다 바뀌지 않음)
function TypedTitle({ text, className = "" }) {
  const chars = [...text];
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [count, setCount] = useState(reduced ? chars.length : 0);

  useEffect(() => {
    if (count >= chars.length) return;
    const t = setTimeout(() => setCount((c) => c + 1), count === 0 ? START_DELAY : stepDelay(count));
    return () => clearTimeout(t);
  }, [count, chars.length]);

  return (
    <h1 aria-label={text} className={className}>
      {chars.map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`inline-block whitespace-pre transition-all duration-200 ease-out ${
            i < count ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          }`}
        >
          {ch}
        </span>
      ))}
    </h1>
  );
}

// 검색창 양옆을 채우는 상품 이미지. 시즌 상품 목록에 없는 서로 다른 카테고리 상품 2개: 어그부츠(방한 패션), 크리스마스트리(크리스마스·연말)
// 검색창(800px 상자)은 그대로 두고, 상자 바깥 좌우에 걸쳐 놓는다. 왼쪽은 300px(1.5배), 오른쪽은 400px(2배).
// 화면이 좁아 바깥 공간이 모자라면 모자란 만큼만 검색창 쪽으로 겹쳐 들어오고(검색창이 위), 가로 스크롤은 생기지 않는다.
const SIDE_LEFT = { id: 7, width: 300 };
const SIDE_RIGHT = { id: 46, width: 400 };
const GAP = 8; // 검색창과 이미지 사이 간격
const EDGE = 16; // 화면 가장자리 여유

function SideProduct({ side, id, width, delay = "0s" }) {
  const src = PRODUCT_IMAGES[id];
  if (!src) return null;
  // 바깥 공간(= 화면 절반 - 검색창 반폭 400px)이 이미지 폭보다 모자랄 때만 안쪽으로 당긴다
  const pull = `calc(-1 * max(0px, ${width + GAP + EDGE + 400}px - 50vw))`;
  const style = { width, [side]: `calc(100% + ${GAP}px)`, [side === "left" ? "marginLeft" : "marginRight"]: pull };
  return (
    <div className="pointer-events-none absolute top-1/2 hidden -translate-y-1/2 xl:block" style={style} aria-hidden="true">
      <img src={src} alt="" className="pendulum h-auto w-full object-contain" style={{ animationDelay: delay }} />
    </div>
  );
}

// 검색 페이지(애플식): 큰 헤드라인 + 크고 둥근 검색창 + 예시 문장. 자연어 문장 입력.
export default function SearchPage() {
  const [query, setQuery] = useState("");
  // 지원 상품이면 상세 분석으로, 아니면 미지원 안내 화면으로 보낸다.
  // 히스토리는 여기서 남기지 않는다 (상세 분석 페이지가 열린 상품 이름을 직접 남긴다)
  const { search, searching, error, retry, choices, pick, clearChoices } = useProductSearch();
  const [ref, shown] = useReveal(0.1);

  return (
    <section
      ref={ref}
      className={`relative mx-auto max-w-[800px] pt-14 pb-24 text-center transition-all duration-700 ease-out md:pt-20 ${
        shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* 뒤에 은은하게 퍼지는 빛 (퍼플렉시티·노션 첫 화면처럼 검색창 쪽으로 시선을 모은다) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.95),rgba(255,255,255,0)_70%)]"
      />
      <TypedTitle
        text="어떤 상품이 궁금하신가요?"
        className="text-[22px] leading-[1.2] font-bold tracking-[-0.02em] whitespace-nowrap text-ink-1 sm:text-[32px] md:text-[44px]"
      />
      <p className="mt-5 text-base leading-normal text-ink-5 md:text-lg">
        문장으로 편하게 물어보세요. 제때가 트렌드를 읽고 발주 타이밍을 알려드려요.
      </p>

      {/* 검색창 양옆에 상품 이미지(아주 넓은 화면에서만): 서로 반대 박자로 위아래 진자 운동 */}
      <div className="relative mt-10 md:mt-12">
        <SideProduct side="right" {...SIDE_LEFT} />
        <SearchInput
          large
          value={query}
          onChange={(v) => {
            setQuery(v);
            clearChoices();
          }}
          onSubmit={search}
          placeholder={PLACEHOLDER}
          className="relative z-10 w-full"
        />
        <SideProduct side="left" {...SIDE_RIGHT} delay="-1.8s" />
      </div>

      {searching && <p role="status" className="mt-6 text-sm text-ink-5">상품을 찾는 중이에요… 문장을 해석하느라 몇 초 걸릴 수 있어요</p>}
      <SearchChoices choices={choices} onPick={pick} className="mt-6" />
      {error && (
        <div className="mt-6">
          <ErrorStateCard variant="server" error={error} onRetry={error.retryable === false ? undefined : retry} />
        </div>
      )}

      {/* 이렇게 물어보세요: 누르면 검색창에 문장이 채워진다 */}
      <div className="mt-12">
        <p className="text-sm font-bold tracking-[0.04em] text-ink-5">이렇게 물어보세요</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {EXAMPLES.map(({ tag, text }) => (
            <button
              key={text}
              type="button"
              onClick={() => setQuery(text)}
              className="group flex cursor-pointer flex-col items-start rounded-2xl bg-surface p-5 text-left shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.1)]"
            >
              <span className="rounded-full bg-surface-soft px-2.5 py-1 text-[11px] leading-none font-bold text-ink-4 ring-1 ring-border">{tag}</span>
              <span className="mt-3 text-[15px] leading-[1.55] font-medium text-ink-1">{text}</span>
              <span className="mt-4 text-sm font-bold text-ink-5 transition-all duration-300 group-hover:translate-x-1 group-hover:text-ink-1">입력해 보기 →</span>
            </button>
          ))}
        </div>
      </div>

      {/* 이용 순서 */}
      <ol className="mt-14 grid grid-cols-1 gap-6 text-left sm:grid-cols-3">
        {STEPS.map(({ title, desc }, i) => (
          <li key={title} className="flex items-start gap-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-1 text-sm font-bold text-white tabular-nums">{i + 1}</span>
            <div>
              <p className="text-base leading-6 font-bold text-ink-1">{title}</p>
              <p className="mt-0.5 text-sm leading-[1.55] text-ink-4">{desc}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* 검색어가 막막할 때 둘러볼 곳 */}
      <div className="mt-14 rounded-3xl bg-surface p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border sm:p-7">
        <p className="text-base font-bold text-ink-1">찾는 상품이 막막하다면</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link to="/products" className="inline-flex h-11 items-center rounded-full bg-[#1c1c1e] px-5 text-[15px] font-bold text-white transition-transform hover:-translate-y-0.5">
            시즌 상품 둘러보기 ›
          </Link>
          <Link to="/trending" className="inline-flex h-11 items-center rounded-full bg-surface-soft px-5 text-[15px] font-bold text-ink-2 ring-1 ring-border transition-all hover:-translate-y-0.5 hover:text-ink-1">
            오늘의 급상승 트렌드 ›
          </Link>
        </div>
      </div>
    </section>
  );
}
