import Card from "@/components/common/Card";
import PageHeader from "@/components/common/PageHeader";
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

// 이용 가이드 페이지: 발주 판정 읽는 법을 정적으로 설명한다
export default function GuidePage() {
  return (
    <>
      <PageHeader pageName="이용 가이드" hideSummary />

      <div className="mt-14">
        <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">제때 이용 가이드</h1>
        <p className="mt-[5px] text-[13px] leading-5 text-ink-5">발주 판정을 읽는 법을 정리했어요.</p>
      </div>

      <Card className="mt-6 p-6">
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
    </>
  );
}
