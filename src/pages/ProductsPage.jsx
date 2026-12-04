import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Skeleton from "@/components/common/Skeleton";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";

// 카테고리 표시 순서 (여기 없는 카테고리는 뒤에 붙는다)
const CATEGORY_ORDER = ["소형가전", "방한용품", "크리스마스", "연말"];

// 상품 이미지 영역 (카탈로그엔 아직 image 필드가 없어서 항상 카테고리 아이콘 플레이스홀더)
function ProductImage({ category }) {
  return (
    <div className="flex h-[120px] w-full items-center justify-center rounded-lg bg-bd-field">
      <img src={CATEGORY_ICON[category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-8 opacity-60" />
    </div>
  );
}

// 상품 카드: 상품만 보여주고(점수/그래프 없음), 누르면 해당 상품 상세 페이지로 간다
function ProductCard({ keyword }) {
  return (
    <Link
      to={`/detail/${keyword.keywordId}`}
      aria-label={`${keyword.name} 상세 보기`}
      className="block cursor-pointer rounded-xl bg-surface px-5 pt-5 pb-5 drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
    >
      <ProductImage category={keyword.category} />
      <h3 className="mt-4 text-lg leading-[27px] font-bold text-ink-1">{keyword.name}</h3>
      {keyword.aliases?.length > 0 && (
        <p className="mt-1 truncate text-xs leading-[18px] text-ink-6">{keyword.aliases.join(" · ")}</p>
      )}
    </Link>
  );
}

function ProductCardSkeleton() {
  return (
    <article aria-hidden="true" className="rounded-xl bg-surface px-5 pt-5 pb-5 drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]">
      <Skeleton className="h-[120px] w-full rounded-lg" />
      <Skeleton className="mt-4 h-[18px] w-[70%] rounded-md" />
    </article>
  );
}

// 상품 페이지: 카테고리별로 나눠서 상품 카드만 보여준다. 위의 칩으로 카테고리 하나만 골라볼 수도 있다.
export default function ProductsPage() {
  const [keywords, setKeywords] = useState([]);
  const [status, setStatus] = useState("loading");
  const [selected, setSelected] = useState("전체");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getKeywords()
      .then((data) => {
        if (!alive) return;
        setKeywords(data?.keywords ?? []);
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, []);

  // 카테고리별로 묶기 (정해둔 순서대로, 모르는 카테고리는 뒤에)
  const groups = useMemo(() => {
    const map = new Map();
    for (const k of keywords) {
      const c = k.category ?? "기타";
      if (!map.has(c)) map.set(c, []);
      map.get(c).push(k);
    }
    const rank = (c) => (CATEGORY_ORDER.includes(c) ? CATEGORY_ORDER.indexOf(c) : CATEGORY_ORDER.length);
    return [...map.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [keywords]);

  const visibleGroups = selected === "전체" ? groups : groups.filter(([c]) => c === selected);

  return (
    <>
      <div className="mt-4">
        <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">상품</h1>
        <p className="mt-[5px] text-[13px] leading-5 text-ink-5">
          카테고리별로 상품을 둘러보고, 카드를 눌러 상세 분석을 확인하세요.
        </p>
      </div>

      {status === "error" && (
        <p className="mt-6 text-sm text-ink-5">상품 목록을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p>
      )}

      {/* 카테고리 선택 칩 */}
      {status === "done" && groups.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {[["전체", keywords.length], ...groups.map(([c, list]) => [c, list.length])].map(([c, count]) => (
            <button
              key={c}
              type="button"
              aria-pressed={selected === c}
              onClick={() => setSelected(c)}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm transition-colors ${
                selected === c
                  ? "border-ink-1 bg-ink-1 font-bold text-white"
                  : "border-border bg-surface text-ink-3 hover:bg-bg"
              }`}
            >
              {c} <span className="opacity-60">{count}</span>
            </button>
          ))}
        </div>
      )}

      {status === "loading" && (
        <div aria-busy="true" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <p role="status" className="sr-only">
            상품 목록을 불러오는 중이에요
          </p>
          {Array.from({ length: 6 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      )}

      {visibleGroups.map(([category, list]) => (
        <section key={category} className="mt-10">
          <h2 className="text-xl leading-[30px] font-bold text-ink-1">
            {category} <span className="text-base font-normal text-ink-5">{list.length}</span>
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((keyword) => (
              <ProductCard key={keyword.keywordId} keyword={keyword} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
