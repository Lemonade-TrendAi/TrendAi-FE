import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import BookmarkButton from "@/components/common/BookmarkButton";
import Button from "@/components/common/Button";
import SaveFeedback from "@/components/common/SaveFeedback";
import useCandidateSave from "@/hooks/useCandidateSave";
import Skeleton from "@/components/common/Skeleton";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";

// 한 페이지에 9개씩(3x3), 최대 3페이지(27칸). 앞쪽 6개는 아래 TOP_IDS(고정)이고 나머지는 노출 대상 상품을 id 순으로 채운다.
// 데이터를 못 불러오거나 상품이 모자라면 그 칸은 "준비 중" 자리 카드로 보여준다.
const PAGE_SIZE = 9;
const MAX_PAGES = 3;
// 핫팩 · 발열조끼 · USB 미니 가습기 · 후드 경량패딩 · 퍼 머플러 · 무드등
const TOP_IDS = [21, 6, 26, 2, 10, 29];

// 유튜브 썸네일 주소 (영상 id만 있으면 된다)
const thumbnail = (videoId) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

// ── 상품 카드 ─────────────────────────────────────────────
function ChangeRate({ rate }) {
  if (rate == null) return null; // 서버가 아직 변화율을 못 구했을 때(null)는 숨긴다
  const up = rate >= 0;
  return (
    <span className={`ml-auto text-[13px] leading-5 font-bold ${up ? "text-rise" : "text-fall"}`}>
      {up ? "↗ +" : "↘ "}
      {rate}%
    </span>
  );
}

// 상품 이미지 영역: 대표 유튜브 영상 썸네일(16:9). 영상이 없으면 연한 회색 박스 + 카테고리 아이콘
function ProductImage({ item }) {
  if (item.videoId) {
    return <img src={thumbnail(item.videoId)} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />;
  }
  return (
    <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-bd-field">
      <img src={CATEGORY_ICON[item.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-6 opacity-60" />
    </div>
  );
}

function ProductCard({ item, saved, onToggle }) {
  return (
    <article className="relative flex h-auto cursor-pointer flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div>
        <ProductImage item={item} />
        {item.scoreChangeRate != null && (
          <div className="mt-3 flex items-center">
            <ChangeRate rate={item.scoreChangeRate} />
          </div>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          <h3 className="text-lg leading-[27px] font-bold text-ink-1">{item.name}</h3>
          {/* 카드 전체를 덮는 상세 링크(after) 위에 올려서 아이콘만 따로 눌린다 */}
          <BookmarkButton saved={saved} name={item.name} onClick={() => onToggle(item.keywordId)} className="relative z-10 -mr-2 shrink-0" />
        </div>
      </div>
      <div>
        <Link
          to={`/detail/${item.keywordId}`}
          className="after:absolute after:inset-0"
          aria-label={`${item.name} 상세 리포트 보기`}
        />
      </div>
    </article>
  );
}

// 데이터가 없는 칸의 자리 카드: 같은 크기의 회색 카드에 "준비 중"만 보여주고 눌리지 않는다.
function PlaceholderCard() {
  return (
    <article
      aria-label="상품 준비 중"
      className="flex h-auto flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]"
    >
      <div>
        <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-bd-field text-sm text-ink-6">
          준비 중
        </div>
        <div className="mt-3 flex h-[27px] items-center">
          <span className="h-[18px] w-[55%] rounded-md bg-divider" />
        </div>
      </div>
    </article>
  );
}

// 페이지 넘기기: ‹ 1 2 3 ›
function Pagination({ page, onChange }) {
  const pages = Array.from({ length: MAX_PAGES }, (_, i) => i + 1);
  const arrow = "flex size-10 items-center justify-center rounded-full transition-colors";
  return (
    <nav aria-label="페이지" className="mt-10 flex items-center justify-center gap-2">
      <button
        type="button"
        aria-label="이전 페이지"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className={`${arrow} ${page === 1 ? "cursor-default text-ink-7" : "cursor-pointer text-ink-1 hover:bg-[#e8e8ec]"}`}
      >
        ‹
      </button>
      {pages.map((n) => (
        <button
          key={n}
          type="button"
          aria-current={n === page ? "page" : undefined}
          onClick={() => onChange(n)}
          className={`${arrow} cursor-pointer text-base ${n === page ? "bg-[#1c1c1e] font-bold text-white" : "text-ink-2 hover:bg-[#e8e8ec]"}`}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        aria-label="다음 페이지"
        disabled={page === MAX_PAGES}
        onClick={() => onChange(page + 1)}
        className={`${arrow} ${page === MAX_PAGES ? "cursor-default text-ink-7" : "cursor-pointer text-ink-1 hover:bg-[#e8e8ec]"}`}
      >
        ›
      </button>
    </nav>
  );
}

// 상품 카드 로딩 모양. ProductCard와 같은 크기라 로딩이 끝나도 레이아웃이 튀지 않는다.
function ProductCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="relative flex h-auto flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]"
    >
      <div>
        <Skeleton className="aspect-video w-full rounded-lg" />
        <div className="mt-3 flex h-[27px] w-[55%] items-center">
          <Skeleton className="h-[18px] w-full rounded-md" />
        </div>
      </div>
    </article>
  );
}

// 트렌드 페이지: 오늘의 급상승 상품을 6개씩 페이지로 넘겨 보여준다.
export default function TrendingPage() {
  const [page, setPage] = useState(1);
  const { savedIds, onToggle, feedbackProps } = useCandidateSave();
  const [ids, setIds] = useState(null); // 전체 칸에 들어갈 상품 id (최대 27개)
  const [, bump] = useState(0); // 캐시가 채워지면 다시 그리기 위한 신호
  const cache = useRef(new Map()); // 상품 id → 카드 데이터 (한 번 불러온 페이지는 다시 안 부른다)
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다
  const [asOfText, setAsOfText] = useState(null); // "12.05 23:04 기준" (마지막 데이터 갱신 시각)

  // 마지막 배치 완료 시각(lastBatchAt)을 "MM.DD HH:mm 기준"으로 만든다. 못 받으면 표시하지 않는다.
  // 서버가 한국 시간("2026-12-05T23:04:56+09:00")으로 주므로 글자를 그대로 잘라 쓴다 (브라우저 시간대 영향 없음).
  useEffect(() => {
    let alive = true;
    api
      .getMeta()
      .then((meta) => {
        const m = /^\d{4}-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(meta?.lastBatchAt ?? "");
        if (alive && m) setAsOfText(`${m[1]}.${m[2]} ${m[3]} 기준`);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // 전체 상품 id 정하기: 고정 6개 + 노출 대상 상품을 id 순으로. 목록을 못 받으면 고정 6개만 쓴다.
  useEffect(() => {
    let alive = true;
    loadSupportedKeywords()
      .then((list) => {
        const rest = list.map((k) => k.keywordId).filter((id) => !TOP_IDS.includes(id));
        if (alive) setIds([...TOP_IDS, ...rest].slice(0, PAGE_SIZE * MAX_PAGES));
      })
      .catch(() => alive && setIds(TOP_IDS));
    return () => {
      alive = false;
    };
  }, []);

  const pageIds = ids ? ids.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : [];

  // 이 페이지에 아직 없는 상품만 불러온다. 상품 정보는 보드 API 한 번, 대표 영상은 상품마다 영상 API로 받는다.
  useEffect(() => {
    if (!ids) return;
    const missing = pageIds.filter((id) => !cache.current.has(id));
    if (missing.length === 0) {
      setStatus("done");
      return;
    }
    let alive = true;
    setStatus("loading");
    Promise.all([api.getBoard(missing, 3), ...missing.map((id) => api.getVideos(id).catch(() => null))])
      .then(([board, ...videos]) => {
        if (!alive) return;
        const byId = new Map((board?.items ?? []).map((i) => [i.keywordId, i]));
        missing.forEach((id, n) => {
          const item = byId.get(id);
          // 데이터가 없는 상품은 null로 기억해 두고 자리 카드로 보여준다
          cache.current.set(id, item ? { ...item, videoId: videos[n]?.videos?.[0]?.videoId ?? null } : null);
        });
        bump((v) => v + 1);
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [ids, page, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">오늘의 급상승 트렌드</h1>
          <p className="mt-3 text-[13px] leading-5 text-ink-5">지금 주목받는 상품</p>
        </div>
        {asOfText && <p className="text-sm leading-5 text-ink-5">{asOfText}</p>}
      </div>

      {status === "error" && (
        <div className="mt-[18px] flex flex-col items-start gap-3">
          <p className="text-sm text-ink-5">트렌드 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <Button onClick={() => setReloadKey((k) => k + 1)} className="px-5">
            다시 시도
          </Button>
        </div>
      )}
      <div
        aria-busy={status === "loading"}
        className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {status === "loading" ? (
          <>
            <p role="status" className="sr-only">
              트렌드 데이터를 불러오는 중이에요
            </p>
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </>
        ) : (
          Array.from({ length: PAGE_SIZE }, (_, i) => {
            const item = pageIds[i] != null ? cache.current.get(pageIds[i]) : null;
            return item ? <ProductCard key={item.keywordId} item={item} saved={savedIds.includes(item.keywordId)} onToggle={onToggle} /> : <PlaceholderCard key={`empty-${page}-${i}`} />;
          })
        )}
      </div>

      <Pagination page={page} onChange={setPage} />
      <SaveFeedback {...feedbackProps} />
    </>
  );
}
