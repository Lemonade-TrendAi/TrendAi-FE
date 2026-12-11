import { Link } from "react-router-dom";
import { BOARD_VERDICT_STYLE } from "@/constants/board";
import useReveal from "@/hooks/useReveal";
import { verdictOf } from "@/utils/boardRules";

// 발주 판정 6가지(가능/시즌 전/위험/늦음/판정 불가/사용 불가). "가능"과 "늦음"은 신뢰도(확실/불확실)에 따라 문구가 둘로 나뉜다.
// 화면에 보이는 문구(label, note)는 boardRules의 verdictOf()를 그대로 쓰고, 여기에는 "언제 이렇게 나오는지"만 덧붙인다.
const VERDICTS = [
  { judgment: "AVAILABLE", confidence: "SURE", when: "도착해서 팔기 시작할 때 수요가 충분하고, 예측도 안정적이에요." },
  { judgment: "AVAILABLE", confidence: "UNSURE", when: "수요는 충분하지만 예측이 덜 확실해서, 상황에 따라 늦어질 수 있어요." },
  { judgment: "EARLY", confidence: null, when: "바람막이처럼 시즌이 아직 안 온 상품이에요. \"늦었다\"가 아니라 \"아직 이르니 나중에 다시 확인\"이라는 뜻이에요." },
  { judgment: "RISKY", confidence: null, when: "수요가 줄어드는 구간이라 팔 수는 있어도 조심해야 해요." },
  { judgment: "LATE", confidence: "SURE", when: "도착할 때 수요가 이미 크게 빠져 있을 가능성이 높아요." },
  { judgment: "LATE", confidence: "UNSURE", when: "수요가 많이 빠졌을 것으로 보이지만, 예측이 덜 확실해서 아직 가능성은 남아 있어요." },
  { judgment: "UNKNOWN", confidence: null, when: "예측 데이터가 부족하거나 오래돼서 판정할 수 없어요." },
  { judgment: "NOT_ALLOWED", confidence: null, when: "배터리·액체 등 제약 때문에 이 공급 방식으로는 들여올 수 없어요." },
];

// 사용 순서
const STEPS = [
  ["검색", "상품과 구매 방식을 문장으로 입력해요. (예: \"핫팩을 해운으로 구매하고 싶어\") 문장에서 못 찾은 값만 따로 물어봐요."],
  ["관심상품", "담아 둔 상품을 한 화면에서 비교해요. 공급 방식별 판정을 카드로 한눈에 볼 수 있어요."],
  ["상세 분석", "상품을 누르면 언제까지 도착해야 팔 수 있는지, 왜 그런 판정인지 자세히 보여줘요."],
];

// 공급 방식과 판매 준비 기간
const SUPPLY = [
  ["국내 도매", "약 4일", "가장 빠르고 수요를 놓칠 걱정이 적어요."],
  ["항공", "약 10일", "해외에서 빠르게 들여와요. 배터리·액체 상품은 불가해요."],
  ["해운", "약 21일", "가장 오래 걸리지만 비용이 낮아요."],
];

// 상세 페이지 구성 설명
const DETAIL_PARTS = [
  ["한 줄 결론", "내가 고른 공급 방식의 판정과, 언제까지 도착하면 되는지 맨 위에서 알려줘요."],
  ["공급 방식 비교", "국내·항공·해운의 도착일, 팔기 시작하는 구간, 그때의 수요(정점 대비 %)를 나란히 비교해요."],
  ["발주 타임라인", "앞으로 56일 수요 곡선이에요. 파란 꺾은선은 예상 수요, 가로선은 가능(40%)·위험(20%) 기준이에요."],
  ["소싱 도우미", "쓸 수 있는 공급 방식과 구매 전에 확인할 것을 알려줘요."],
  ["채널별 신호", "유튜브·검색·쇼핑의 관심 변화를 함께 보여줘요."],
  ["판단 근거", "판정이 나온 이유를 문장으로 설명해요."],
];

// 알아두면 좋은 점
const TIPS = [
  ["판정은 예측이에요", "수요 곡선을 바탕으로 한 예측이라 결과를 보장하지는 않아요. 발주 전 공급처 재고와 가격도 꼭 확인해 주세요."],
  ["추천 방식", "쓸 수 있는 방식 중 \"가능\"인 것을 국내 → 해운 → 항공 순서로, 가장 저렴한 것부터 추천해요."],
  ["항공이 안 되는 상품", "배터리·액체 상품은 항공을 고르면 해운 기준으로 바꿔서 보여줘요."],
  ["\"확인 필요\" 표시", "영상에서 AI가 뽑은 정보라 확정이 아니에요. 공급처에 직접 확인해 주세요."],
  ["판매 준비 기간", "상품이 도착한 뒤 판매를 시작할 때까지 걸리는 날(0~30일)이에요. 바꾸면 판정이 다시 계산돼요."],
  ["직접 입력한 기간", "상세 페이지에서 공급 방식을 \"직접 입력\"으로 고르고 걸리는 일수를 쓰면, 도착 마감 일수와 견줘서 가능/위험/늦음을 알려줘요. 보드에서는 판정 불가로 나와요."],
  ["과거 시점 보기", "주소 끝에 ?asOf=2024-11-20 처럼 날짜를 붙이면 그날 기준으로 다시 볼 수 있어요."],
];

// 판정 색에서 글자색 클래스만 뽑아 왼쪽 띠 색으로 쓴다 (예: "text-bd-ok")
const accentOf = (judgment) => BOARD_VERDICT_STYLE[judgment]?.split(" ").find((c) => c.startsWith("text-")) ?? "text-ink-5";

// 위쪽 빠른 이동 알약 (id는 아래 각 섹션과 맞춘다)
const SECTIONS = [
  { id: "steps", no: "01", title: "이렇게 사용해요" },
  { id: "verdicts", no: "02", title: "발주 판정 6가지" },
  { id: "supply", no: "03", title: "공급 방식 3가지" },
  { id: "detail", no: "04", title: "상세 분석 읽는 법" },
  { id: "tips", no: "05", title: "알아두면 좋아요" },
];

// 스크롤하면 아래에서 위로 부드럽게 나타나는 틀
function Reveal({ className = "", children, ...rest }) {
  const [ref, shown] = useReveal(0.08);
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"} ${className}`} {...rest}>
      {children}
    </div>
  );
}

// 섹션 머리: 큰 번호 + 제목 + 설명 (스트라이프·애플 도움말 같은 문서형 머리글)
function Section({ id, no, title, desc, children }) {
  return (
    <Reveal id={id} className="mt-16 scroll-mt-24">
      <div className="flex items-baseline gap-3">
        <span className="text-sm font-bold tracking-[0.12em] text-ink-6 tabular-nums">{no}</span>
        <h2 className="text-[28px] leading-9 font-bold tracking-[-0.02em] text-ink-1">{title}</h2>
      </div>
      {desc && <p className="mt-2 max-w-[760px] text-base leading-[1.7] text-ink-4">{desc}</p>}
      <div className="mt-6">{children}</div>
    </Reveal>
  );
}

const jumpTo = (id) => (e) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

// 이용 가이드 페이지: 사용 순서, 판정 읽는 법, 공급 방식, 상세 페이지 구성, 알아둘 점을 정적으로 설명한다
export default function GuidePage() {
  return (
    <>
      {/* 머리글 + 빠른 이동 */}
      <div className="mt-4">
        <p className="text-xs font-bold tracking-[0.16em] text-ink-5">GUIDE</p>
        <h1 className="mt-2 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">제때 이용 가이드</h1>
        <p className="mt-3 text-base leading-6 text-ink-4">제때를 처음 쓰는 분을 위한 사용법과 판정 읽는 법을 정리했어요.</p>
        <nav aria-label="빠른 이동" className="mt-7 flex flex-wrap gap-2.5">
          {SECTIONS.map(({ id, no, title }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={jumpTo(id)}
              className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-medium text-ink-2 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border transition-all hover:-translate-y-0.5 hover:text-ink-1 hover:shadow-[0_6px_16px_rgba(0,0,0,0.1)]"
            >
              <span className="text-xs font-bold text-ink-6 tabular-nums">{no}</span>
              {title}
            </a>
          ))}
        </nav>
      </div>

      <Section id="steps" no="01" title="이렇게 사용해요" desc="세 단계면 충분해요.">
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {STEPS.map(([title, desc], i) => (
            <li key={title} className="relative overflow-hidden rounded-3xl bg-surface p-7 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.1)]">
              {/* 큰 숫자를 흐리게 깔아서 순서가 한눈에 보이게 */}
              <span className="absolute -top-3 right-4 text-[96px] leading-none font-black text-ink-1/[0.06] tabular-nums" aria-hidden="true">{i + 1}</span>
              <span className="flex size-10 items-center justify-center rounded-full bg-ink-1 text-sm font-bold text-white tabular-nums">{i + 1}</span>
              <p className="mt-5 text-xl font-bold text-ink-1">{title}</p>
              <p className="mt-2 text-[15px] leading-[1.7] text-ink-4">{desc}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        id="verdicts"
        no="02"
        title="발주 판정 6가지"
        desc="공급 방식(국내·항공·해운)과 판매 준비 기간에 따라, 상품이 도착해 팔기 시작할 때쯤 수요가 충분한지 판정해요. 가능과 늦음은 예측이 얼마나 확실한지에 따라 문구가 둘로 나뉘어요."
      >
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {VERDICTS.map(({ judgment, confidence, when }) => {
            const { label, note } = verdictOf({ judgment, confidence });
            return (
              <li key={`${judgment}-${confidence}`} className="relative flex flex-col gap-3 overflow-hidden rounded-2xl bg-surface py-5 pr-6 pl-7 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border">
                {/* 왼쪽 색 띠 = 이 판정의 색 */}
                <span className={`absolute inset-y-0 left-0 w-1.5 bg-current ${accentOf(judgment)}`} aria-hidden="true" />
                <span className={`inline-flex h-9 w-fit items-center rounded-full px-4 text-sm font-bold whitespace-nowrap ${BOARD_VERDICT_STYLE[judgment]}`}>{label}</span>
                <div>
                  <p className="text-[15px] leading-[1.55] font-bold text-ink-1">{note}</p>
                  <p className="mt-1 text-sm leading-[1.6] text-ink-4">{when}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="supply" no="03" title="공급 방식 3가지" desc="걸리는 기간이 다르고, 판정은 이 기간에 판매 준비 기간을 더해 계산해요.">
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SUPPLY.map(([name, days, desc]) => {
            const n = parseInt(days.replace(/\D/g, ""), 10);
            return (
              <li key={name} className="rounded-3xl bg-surface p-7 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,0,0,0.1)]">
                <p className="text-base font-bold text-ink-3">{name}</p>
                <p className="mt-2 text-[44px] leading-none font-extrabold tracking-[-0.03em] text-ink-1 tabular-nums">
                  {n}
                  <span className="ml-1 text-lg font-bold text-ink-4">일</span>
                </p>
                {/* 걸리는 기간을 가장 긴 21일 기준 막대로 비교 */}
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
                  <div className="h-full rounded-full bg-ink-1" style={{ width: `${(n / 21) * 100}%` }} />
                </div>
                <p className="mt-4 text-[15px] leading-[1.65] text-ink-4">{desc}</p>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 rounded-2xl bg-surface-soft px-5 py-4 text-sm leading-[1.7] text-ink-3 ring-1 ring-border/60">
          더 빨리 도착한다고 항상 판정이 좋은 건 아니에요. 수요는 오르내릴 수 있어서, 도착해서 팔기 시작하는 시기의 수요를 기준으로 판정해요.
        </p>
      </Section>

      <Section id="detail" no="04" title="상세 분석 화면 읽는 법" desc="위에서부터 순서대로 보면 돼요.">
        <ol className="relative">
          {/* 번호를 잇는 세로선 */}
          <span className="absolute top-5 bottom-5 left-[19px] w-px bg-border" aria-hidden="true" />
          {DETAIL_PARTS.map(([name, desc], i) => (
            <li key={name} className="relative flex gap-5 pb-6 last:pb-0">
              <span className="z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-bold text-ink-1 shadow-[0_1px_3px_rgba(0,0,0,0.1)] ring-1 ring-border tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1 rounded-2xl bg-surface px-6 py-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border">
                <p className="text-base font-bold text-ink-1">{name}</p>
                <p className="mt-1 text-[15px] leading-[1.65] text-ink-4">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="tips" no="05" title="알아두면 좋아요" desc="눌러서 펼쳐 보세요.">
        <div className="flex flex-col gap-3">
          {TIPS.map(([name, desc], i) => (
            <details key={name} open={i === 0} className="group rounded-2xl bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border transition-shadow open:shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-4 text-base font-bold text-ink-1 [&::-webkit-details-marker]:hidden">
                {name}
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-soft text-ink-3 ring-1 ring-border transition-transform duration-300 group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="px-6 pb-5 text-[15px] leading-[1.7] text-ink-4">{desc}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* 마무리: 바로 써 보기 */}
      <Reveal className="mt-16 mb-4 rounded-3xl bg-ink-1 px-8 py-10 text-center text-white md:py-12">
        <p className="text-2xl font-bold tracking-[-0.01em] md:text-[28px]">이제 직접 확인해 볼까요?</p>
        <p className="mt-2 text-base text-white/70">궁금한 상품을 문장으로 물어보면 발주 타이밍을 알려드려요.</p>
        <Link to="/search" className="mt-6 inline-flex h-12 items-center rounded-full bg-white px-7 text-base font-bold text-ink-1 transition-transform hover:-translate-y-0.5">
          검색하러 가기 →
        </Link>
      </Reveal>
    </>
  );
}
