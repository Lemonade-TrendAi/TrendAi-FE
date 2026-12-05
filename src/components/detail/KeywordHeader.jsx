import Card from "@/components/common/Card";
import Skeleton from "@/components/common/Skeleton";
import Sparkline from "@/components/common/Sparkline";
import StageCurve from "@/components/detail/StageCurve";
import { PRODUCT_IMAGES } from "@/constants/productImages";
import { STAGE_LABEL } from "@/constants/ui";
import { formatChange } from "@/utils/format";

// 키워드 이름 + 현재 단계 + 오른쪽 트렌드 지수 박스(최근 7일 그래프)
// loading: 불러오는 중. 글자(라벨)는 그대로 두고 카테고리/단계/점수 같은 값만 회색 블록으로 비운다.
// name: 로딩 중에 알고 있는 상품 이름 (없으면 이름 자리도 회색 블록)
export default function KeywordHeader({ analysis, loading = false, name: knownName, keywordId }) {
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
              <div className="relative top-[5px] ml-10 flex items-center">
                <span className="text-sm leading-[1.5] text-ink-5">현재 단계:</span>
                <Skeleton className="ml-[17px] h-7 w-14 rounded-md" />
              </div>
            </div>
            {image && <img src={image} alt="" className="mt-5 h-[160px] w-auto max-w-[360px] object-contain" />}
          </div>
          <Skeleton className="ml-6 h-[80px] w-[220px] shrink-0 rounded-md sm:ml-10 sm:h-[100px] sm:w-[280px] lg:ml-16 lg:h-[110px] lg:w-[320px] xl:ml-25 xl:h-[130px] xl:w-[360px]" />
        </div>

        <div className="relative h-[146px] w-[325px] shrink-0 rounded-xl bg-surface-soft px-7 pt-[17px]">
          <p className="text-xs leading-[1.5] text-ink-5">트렌드 지수</p>
          <Skeleton className="my-[10px] h-10 w-24 rounded-md" />
          <Skeleton className="mt-[13px] h-3.5 w-[130px] rounded" />
          <Skeleton className="absolute top-[60px] right-7 h-[27px] w-20 rounded-md" />
        </div>
      </Card>
    );
  }

  const { name, category, stage, trendScore, scoreChangeRate, trendScoreHistory } = analysis;
  const up = (scoreChangeRate ?? 0) >= 0;
  const scores = trendScoreHistory?.scores ?? [];

  return (
    <Card className="flex justify-between p-[23px] overflow-x-auto">
      <div className="flex items-center">
        <div className="shrink-0 pt-[11px]">
          <span className="inline-block rounded-xl bg-tag px-3 py-1 text-xs leading-[1.5] font-bold text-primary">
            겨울 {category}
          </span>
          <div className="mt-[15px] flex items-center">
            <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">{name}</h1>
            <div className="relative top-[5px] ml-10 flex items-center">
              <span className="text-sm leading-[1.5] text-ink-5">현재 단계:</span>
              <span className="ml-[17px] rounded-md bg-primary px-3.5 py-1 text-[13px] leading-[1.5] font-bold text-white">
                {STAGE_LABEL[stage] ?? stage}
              </span>
            </div>
          </div>
          {image && <img src={image} alt="" className="mt-5 h-[160px] w-auto max-w-[360px] object-contain" />}
        </div>
        <StageCurve
          stage={stage}
          className="ml-6 h-[80px] w-[220px] shrink-0 sm:ml-10 sm:h-[100px] sm:w-[280px] lg:ml-16 lg:h-[110px] lg:w-[320px] xl:ml-25 xl:h-[130px] xl:w-[360px]"
        />
      </div>

      <div className="relative h-[146px] w-[325px] shrink-0 rounded-xl bg-surface-soft px-7 pt-[17px]">
        <p className="text-xs leading-[1.5] text-ink-5">트렌드 지수</p>
        <p className="flex items-baseline gap-2">
          <span className="text-[40px] leading-[1.5] font-bold text-primary">{trendScore ?? "-"}</span>
          <span className="text-xl leading-[1.5] text-ink-2">점</span>
        </p>
        {scoreChangeRate != null && (
          <p className={`mt-[9px] text-[13px] leading-[1.5] ${up ? "text-rise" : "text-fall"}`}>
            {formatChange(scoreChangeRate)} (전일 대비)
          </p>
        )}
        {scores.length >= 2 && (
          <Sparkline
            data={scores.slice(-7)}
            trend={up ? "up" : "down"}
            height={27}
            className="absolute top-[60px] right-7"
          />
        )}
      </div>
    </Card>
  );
}
