import Card from "@/components/common/Card";
import PageHeader from "@/components/common/PageHeader";
import SectionTitle from "@/components/common/SectionTitle";
import { STAGE_LABEL } from "@/constants/ui";

const STAGE_INFO = [
  { key: "LEADING", desc: "관련 콘텐츠가 막 생기기 시작하는 단계예요. 아직 수요로 이어지기 전이라 신호를 더 지켜봐요." },
  { key: "SPREADING", desc: "유튜브 리뷰·검색량이 함께 늘어나는 단계예요. 수요가 한창 커지는 시기예요." },
  { key: "CONVERTING", desc: "검색이 실제 구매(쇼핑 클릭)로 이어지는 단계예요. 도착이 늦으면 수요가 줄어든 뒤에 입고될 수 있어요." },
  { key: "SATURATED", desc: "이미 정점을 지난 단계예요. 지금 발주하면 대부분 정점 이후에 도착해요." },
];

// 이용 가이드 페이지: 트렌드 지수, 그래프(스파크라인), 수요 4단계 읽는 법을 정적으로 설명한다
export default function GuidePage() {
  return (
    <>
      <PageHeader pageName="이용 가이드" hideSummary />

      <div className="mt-14">
        <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">제때 이용 가이드</h1>
        <p className="mt-[5px] text-[13px] leading-5 text-ink-5">트렌드 지수, 그래프, 수요 단계를 읽는 법을 정리했어요.</p>
      </div>

      <Card className="mt-6 p-6">
        <SectionTitle
          title="트렌드 지수란?"
          description="유튜브 리뷰 영상, 네이버 검색량, 네이버 쇼핑 클릭을 종합해 0~100점으로 환산한 값이에요. 점수가 높을수록 지금 그 상품에 수요가 몰리고 있다는 뜻이에요."
        />
      </Card>

      <Card className="mt-4 p-6">
        <SectionTitle
          title="그래프(스파크라인) 읽는 법"
          description="카드 옆의 작은 선 그래프는 최근 7일간 트렌드 지수의 변화예요. 선이 위로 향하면 지수가 오르는 중, 아래로 향하면 내려가는 중이라는 뜻이에요."
        />
      </Card>

      <Card className="mt-4 p-6">
        <SectionTitle
          title="수요 4단계"
          description="상품마다 아래 네 단계 중 하나에 있어요. 단계는 지금 위치를 알려주는 참고 정보이고, 발주 판정(가능/위험/늦음)은 수요 곡선으로 따로 계산해요."
          className="mb-4"
        />
        <ul className="flex flex-col gap-3">
          {STAGE_INFO.map(({ key, desc }) => (
            <li key={key} className="rounded-lg bg-bg px-4 py-3">
              <p className="text-sm font-bold text-primary">{STAGE_LABEL[key]}</p>
              <p className="mt-1 text-sm leading-[1.5] text-ink-4">{desc}</p>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
