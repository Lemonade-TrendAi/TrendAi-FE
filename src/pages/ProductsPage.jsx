import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import PageHeader from "@/components/common/PageHeader";
import Skeleton from "@/components/common/Skeleton";
import Sparkline from "@/components/common/Sparkline";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";

// 상품 이미지 영역 (카탈로그엔 아직 image 필드가 없어서 항상 카테고리 아이콘 플레이스홀더)
function ProductImage({ category }) {
  return (
    <div className="flex h-[88px] w-full items-center justify-center rounded-lg bg-bd-field">
      <img src={CATEGORY_ICON[category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-6 opacity-60" />
    </div>
  );
}

// trend가 있으면(점수/그래프 있는 6개) 상세 분석으로 가는 카드, 없으면(나머지 9개) "분석 준비중" 카드
function CatalogCard({ keyword, trend }) {
  const analyzed = trend != null;

  const body = (
    <article
      className={`flex h-auto flex-col rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)] ${
        analyzed ? "transition-all duration-200 hover:-translate-y-1 hover:shadow-md" : ""
      }`}
    >
      <ProductImage category={keyword.category} />
      <div className="mt-3 flex items-center gap-2.5">
        <span className="text-[13px] leading-5 text-ink-4">{keyword.category}</span>
        {!analyzed && (
          <span className="ml-auto rounded-md bg-bd-field px-2 py-0.5 text-xs font-medium text-ink-5">분석 준비중</span>
        )}
      </div>
      <h3 className="mt-3.5 text-lg leading-[27px] font-bold text-ink-1">{keyword.name}</h3>
      {keyword.aliases?.length > 0 && (
        <p className="mt-1 truncate text-xs leading-[18px] text-ink-6">{keyword.aliases.join(" · ")}</p>
      )}
      {analyzed ? (
        <div className="mt-3.5 flex items-center gap-3">
          <Sparkline data={trend.sparkline} trend={trend.scoreChangeRate >= 0 ? "up" : "down"} />
          <span className="ml-auto text-xl leading-[30px] font-bold text-ink-1">{trend.trendScore}점</span>
        </div>
      ) : (
        <p className="mt-3.5 text-xs leading-[18px] text-ink-6">분석 데이터가 아직 없어요.</p>
      )}
    </article>
  );

  if (!analyzed) return body;
  return (
    <Link to={`/detail/${keyword.keywordId}`} className="block cursor-pointer" aria-label={`${keyword.name} 상세 분석 보기`}>
      {body}
    </Link>
  );
}

function CatalogCardSkeleton() {
  return (
    <article aria-hidden="true" className="flex h-auto flex-col rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]">
      <Skeleton className="h-[88px] w-full rounded-lg" />
      <Skeleton className="mt-3 h-3.5 w-14 rounded" />
      <Skeleton className="mt-3.5 h-[18px] w-[70%] rounded-md" />
    </article>
  );
}

// 상품 카탈로그 페이지: getKeywords()(전체 15개) + getTrendingTop6()(점수/그래프 있는 6개)를 합쳐서 보여준다
export default function ProductsPage() {
  const [keywords, setKeywords] = useState([]);
  const [trendMap, setTrendMap] = useState({});
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    Promise.all([api.getKeywords(), api.getTrendingTop6()])
      .then(([keywordsData, trendData]) => {
        if (!alive) return;
        setKeywords(keywordsData?.keywords ?? []);
        setTrendMap(Object.fromEntries((trendData?.items ?? []).map((item) => [item.keywordId, item])));
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <PageHeader pageName="상품" hideSummary />

      <div className="mt-14">
        <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">전체 상품 카탈로그</h1>
        <p className="mt-[5px] text-[13px] leading-5 text-ink-5">분석 가능한 상품과 분석 준비 중인 상품을 모두 확인하세요.</p>
      </div>

      {status === "error" && <p className="mt-6 text-sm text-ink-5">상품 목록을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p>}

      <div aria-busy={status === "loading"} className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {status === "loading" && (
          <>
            <p role="status" className="sr-only">
              상품 목록을 불러오는 중이에요
            </p>
            {Array.from({ length: 9 }, (_, i) => (
              <CatalogCardSkeleton key={i} />
            ))}
          </>
        )}
        {keywords.map((keyword) => (
          <CatalogCard key={keyword.keywordId} keyword={keyword} trend={trendMap[keyword.keywordId]} />
        ))}
      </div>
    </>
  );
}
