import Card from "@/components/common/Card";
import Skeleton from "@/components/common/Skeleton";
import VerdictBanner from "@/components/detail/VerdictBanner";
import { PRODUCT_IMAGES } from "@/constants/productImages";

// 키워드 이름 + 카테고리 + 상품 이미지 + (오른쪽) 판정 결론
// loading: 불러오는 중. 카테고리 같은 값만 회색 블록으로 비운다.
// name: 로딩 중에 알고 있는 상품 이름 (없으면 이름 자리도 회색 블록)
export default function KeywordHeader({ analysis, loading = false, name: knownName, keywordId, timeline, settings }) {
  const image = PRODUCT_IMAGES[keywordId];
  if (loading) {
    return (
      <Card className="flex justify-between p-[23px] overflow-x-auto" aria-busy="true">
        <div className="flex items-center">
          <div className="shrink-0 pt-[11px]">
            <Skeleton className="h-[26px] w-20 rounded-md" />
            <div className="mt-[15px] flex items-center">
              {knownName ? (
                <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">{knownName}</h1>
              ) : (
                <Skeleton className="h-8 w-[120px] rounded-md" />
              )}
            </div>
            {image && <img src={image} alt="" className="mt-5 h-[160px] w-auto max-w-[360px] object-contain" />}
          </div>
        </div>
        <div className="min-w-0 shrink-0 self-center md:w-[420px]">
          <VerdictBanner loading bare />
        </div>
      </Card>
    );
  }

  const { name, category } = analysis;

  return (
    <Card className="flex justify-between p-[23px] overflow-x-auto">
      <div className="flex items-center">
        <div className="shrink-0 pt-[11px]">
          {category && (
            <span className="inline-block rounded-xl bg-tag px-3 py-1 text-xs leading-[1.5] font-bold text-primary">
              {category}
            </span>
          )}
          <div className="mt-[15px] flex items-center">
            <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">{name}</h1>
          </div>
          {image && <img src={image} alt="" className="mt-5 h-[160px] w-auto max-w-[360px] object-contain" />}
        </div>
      </div>
      {/* 오른쪽: 내가 고른 공급 방식 기준 판정 결론 (가능/위험/늦음 + 한 줄 설명) */}
      <div className="min-w-0 shrink-0 self-center md:w-[420px]">
        <VerdictBanner analysis={analysis} timeline={timeline} settings={settings} bare />
      </div>
    </Card>
  );
}
