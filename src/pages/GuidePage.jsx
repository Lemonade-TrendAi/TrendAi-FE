import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import { BOARD_VERDICT_STYLE } from "@/constants/board";
import { verdictOf } from "@/utils/boardRules";

// 발주 판정 5가지(가능/위험/늦음/판정 불가/쓸 수 없음). "가능"과 "늦음"은 신뢰도(확실/불확실)에 따라 문구가 둘로 나뉜다.
// 화면에 보이는 문구(label, note)는 boardRules의 verdictOf()를 그대로 쓰고, 여기에는 "언제 이렇게 나오는지"만 덧붙인다.
const VERDICTS = [
  { judgment: "AVAILABLE", confidence: "SURE", when: "도착해서 팔기 시작할 때 수요가 충분하고, 예측도 안정적이에요." },
  { judgment: "AVAILABLE", confidence: "UNSURE", when: "수요는 충분하지만 예측이 덜 확실해서, 상황에 따라 늦어질 수 있어요." },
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

// 이용 가이드 페이지: 사용 순서, 판정 읽는 법, 공급 방식, 상세 페이지 구성, 알아둘 점을 정적으로 설명한다
export default function GuidePage() {
  return (
    <>
      <div>
        <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">제때 이용 가이드</h1>
        <p className="mt-[5px] text-[13px] leading-5 text-ink-5">제때를 처음 쓰는 분을 위한 사용법과 판정 읽는 법을 정리했어요.</p>
      </div>

      <Card className="mt-6 p-6">
        <SectionTitle title="이렇게 사용해요" description="세 단계면 충분해요." className="mb-4" />
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {STEPS.map(([title, desc], i) => (
            <li key={title} className="rounded-lg bg-bg px-4 py-4">
              <span className="flex size-7 items-center justify-center rounded-full bg-ink-1 text-xs font-bold text-white">{i + 1}</span>
              <p className="mt-3 text-sm font-bold text-ink-2">{title}</p>
              <p className="mt-1 text-[13px] leading-[1.6] text-ink-4">{desc}</p>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="mt-4 p-6">
        <SectionTitle
          title="발주 판정 5가지"
          description="공급 방식(국내·항공·해운)과 판매 준비 기간에 따라, 상품이 도착해 팔기 시작할 때쯤 수요가 충분한지 판정해요. 가능과 늦음은 예측이 얼마나 확실한지에 따라 문구가 둘로 나뉘어요."
          className="mb-4"
        />
        <ul className="flex flex-col gap-3">
          {VERDICTS.map(({ judgment, confidence, when }) => {
            const { label, note } = verdictOf({ judgment, confidence });
            return (
              <li key={`${judgment}-${confidence}`} className="flex flex-col gap-2 rounded-lg bg-bg px-4 py-3 md:flex-row md:items-center md:gap-4">
                <span
                  className={`inline-flex h-8 w-fit shrink-0 items-center rounded-md px-3 text-sm font-bold whitespace-nowrap md:w-[200px] ${BOARD_VERDICT_STYLE[judgment]}`}
                >
                  {label}
                </span>
                <div>
                  <p className="text-sm leading-[1.5] font-bold text-ink-2">{note}</p>
                  <p className="mt-0.5 text-[13px] leading-[1.5] text-ink-4">{when}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="mt-4 p-6">
        <SectionTitle title="공급 방식 3가지" description="걸리는 기간이 다르고, 판정은 이 기간에 판매 준비 기간을 더해 계산해요." className="mb-4" />
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SUPPLY.map(([name, days, desc]) => (
            <li key={name} className="rounded-lg bg-bg px-4 py-4">
              <p className="text-sm font-bold text-ink-2">
                {name} <span className="ml-1 font-normal text-ink-4">{days}</span>
              </p>
              <p className="mt-1 text-[13px] leading-[1.6] text-ink-4">{desc}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-[1.6] text-ink-4">
          더 빨리 도착한다고 항상 판정이 좋은 건 아니에요. 수요는 오르내릴 수 있어서, 도착해서 팔기 시작하는 시기의 수요를 기준으로 판정해요.
        </p>
      </Card>

      <Card className="mt-4 p-6">
        <SectionTitle title="상세 분석 화면 읽는 법" description="위에서부터 순서대로 보면 돼요." className="mb-4" />
        <dl className="flex flex-col gap-3">
          {DETAIL_PARTS.map(([name, desc]) => (
            <div key={name} className="flex flex-col gap-1 rounded-lg bg-bg px-4 py-3 md:flex-row md:gap-4">
              <dt className="shrink-0 text-sm font-bold text-ink-2 md:w-[140px]">{name}</dt>
              <dd className="text-[13px] leading-[1.6] text-ink-4">{desc}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="mt-4 p-6">
        <SectionTitle title="알아두면 좋아요" className="mb-4" />
        <dl className="flex flex-col gap-3">
          {TIPS.map(([name, desc]) => (
            <div key={name} className="flex flex-col gap-1 rounded-lg bg-bg px-4 py-3 md:flex-row md:gap-4">
              <dt className="shrink-0 text-sm font-bold text-ink-2 md:w-[140px]">{name}</dt>
              <dd className="text-[13px] leading-[1.6] text-ink-4">{desc}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
