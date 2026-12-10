import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import BookmarkButton from "@/components/common/BookmarkButton";
import Button from "@/components/common/Button";
import SaveFeedback from "@/components/common/SaveFeedback";
import useCandidateSave from "@/hooks/useCandidateSave";
import Skeleton from "@/components/common/Skeleton";
import useReveal from "@/hooks/useReveal";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";
import { growthOf, rankByGrowth } from "@/utils/trendRank";

// 한 페이지에 9개씩(1페이지는 1~3위 큰 카드 + 4~9위 차트 행), 최대 3페이지(27칸). 노출 대상 상품을 급상승 순위(최근 증가 비율 평균, utils/trendRank.js)대로 채운다.
// 데이터를 못 불러오거나 상품이 모자라면 그 칸은 "준비 중" 자리 카드로 보여준다.
const PAGE_SIZE = 9;
const MAX_PAGES = 3;
const FEATURED = 3; // 1페이지 맨 위에 큰 카드로 보여 줄 상위 개수

// 유튜브 썸네일 주소 (영상 id만 있으면 된다)
const thumbnail = (videoId) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

// ── 화면 부품 ─────────────────────────────────────────────
// 참고한 구성: 구글 트렌드(실시간 급상승 + 증감 표시), 스포티파이·멜론 차트(큰 순위 숫자 + 변동 화살표), 무신사 랭킹(상위권은 큰 이미지 카드).
//  1~3위는 큰 사진 카드(1페이지), 나머지는 한 줄 차트 행으로 보여 준다.

// 스크롤하면 아래에서 위로 부드럽게 나타나는 틀 (delay로 하나씩 차례대로)
function Reveal({ delay = 0, className = "", children }) {
  const [ref, shown] = useReveal(0.1);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

// 어제 대비 순위 변화 알약: ▲ 2(빨강, 상승) / ▼ 1(파랑, 하락) / — (그대로). 어제 기록이 없으면 아무것도 안 보인다.
function Delta({ delta, onDark = false }) {
  if (delta == null) return null;
  const base = "inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs leading-none font-bold tabular-nums";
  if (delta > 0) return <span className={`${base} ${onDark ? "bg-rise text-white" : "bg-rise/10 text-rise"}`}>▲ {delta}</span>;
  if (delta < 0) return <span className={`${base} ${onDark ? "bg-fall text-white" : "bg-fall/10 text-fall"}`}>▼ {Math.abs(delta)}</span>;
  return <span className={`${base} ${onDark ? "bg-white/20 text-white" : "bg-surface-soft text-ink-5 ring-1 ring-border"}`}>—</span>;
}

// 1~3위 큰 카드: 영상 썸네일을 배경으로 크게, 왼쪽 위에 큰 순위 숫자, 아래에 이름·분야·변동
function FeaturedCard({ item, saved, onToggle }) {
  return (
    <article className="group relative isolate h-[340px] cursor-pointer overflow-hidden rounded-3xl bg-ink-1 text-white shadow-[0_10px_30px_rgba(0,0,0,0.14)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_48px_rgba(0,0,0,0.26)]">
      {item.videoId ? (
        <img src={thumbnail(item.videoId)} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-700 group-hover:scale-110" />
      ) : (
        <div className="absolute inset-0 -z-10 flex items-center justify-center bg-gradient-to-br from-[#3a3a40] to-[#1c1c1e]">
          <img src={CATEGORY_ICON[item.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-16 opacity-30 invert" />
        </div>
      )}
      {/* 글자가 잘 읽히도록 위·아래를 어둡게 */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/25 to-black/40" />

      <div className="flex items-start justify-between p-5">
        <span className="text-[84px] leading-[0.85] font-black tracking-[-0.06em] tabular-nums drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]">{item.rank ?? ""}</span>
        <BookmarkButton saved={saved} name={item.name} onClick={() => onToggle(item.keywordId)} className="relative z-10 shrink-0 rounded-full bg-white/90 backdrop-blur" />
      </div>

      <div className="absolute inset-x-0 bottom-0 p-6">
        <div className="flex flex-wrap items-center gap-2">
          {item.category && <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur">{item.category}</span>}
          <Delta delta={item.rankDelta} onDark />
        </div>
        <h3 className="mt-3 text-[26px] leading-[1.25] font-extrabold tracking-[-0.02em]">{item.name}</h3>
      </div>

      <Link to={`/detail/${item.keywordId}`} className="absolute inset-0 z-[1]" aria-label={`${item.name} 상세 리포트 보기`} />
    </article>
  );
}

// 4위부터: 한 줄 차트 행 (큰 순위 숫자 + 작은 썸네일 + 이름·분야 + 변동 + 저장)
function ChartRow({ item, saved, onToggle }) {
  return (
    <article className="group relative flex cursor-pointer items-center gap-4 rounded-2xl bg-surface p-3 pr-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,0,0,0.1)]">
      <span className="w-11 shrink-0 text-center text-[28px] leading-none font-extrabold tracking-[-0.04em] text-ink-1 tabular-nums">{item.rank ?? "-"}</span>
      <div className="relative aspect-video w-[128px] shrink-0 overflow-hidden rounded-xl bg-bd-field">
        {item.videoId ? (
          <img src={thumbnail(item.videoId)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-110" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <img src={CATEGORY_ICON[item.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-6 opacity-60" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-lg leading-7 font-bold text-ink-1">{item.name}</h3>
        {item.category && <span className="mt-1 inline-block rounded-full bg-surface-soft px-2.5 py-0.5 text-xs text-ink-4 ring-1 ring-border">{item.category}</span>}
      </div>
      <Delta delta={item.rankDelta} />
      {/* 카드 전체를 덮는 상세 링크(after) 위에 올려서 아이콘만 따로 눌린다 */}
      <BookmarkButton saved={saved} name={item.name} onClick={() => onToggle(item.keywordId)} className="relative z-10 -mr-1 shrink-0" />
      <Link to={`/detail/${item.keywordId}`} className="after:absolute after:inset-0" aria-label={`${item.name} 상세 리포트 보기`} />
    </article>
  );
}

// 데이터가 없는 칸의 자리 카드: 눌리지 않는다.
function PlaceholderFeatured() {
  return (
    <article aria-label="상품 준비 중" className="flex h-[340px] items-center justify-center rounded-3xl bg-surface-soft text-sm text-ink-6 ring-1 ring-border">
      준비 중
    </article>
  );
}
function PlaceholderRow() {
  return (
    <article aria-label="상품 준비 중" className="flex items-center gap-4 rounded-2xl bg-surface-soft p-3 pr-4 ring-1 ring-border">
      <span className="w-11 shrink-0 text-center text-[28px] leading-none font-extrabold text-ink-7">-</span>
      <div className="flex aspect-video w-[128px] shrink-0 items-center justify-center rounded-xl bg-divider text-xs text-ink-6">준비 중</div>
      <span className="h-[18px] w-[40%] rounded-md bg-divider" />
    </article>
  );
}

// 섹션 제목 (영문 작은 라벨 + 큰 제목 + 오른쪽 보조 글)
function SectionHead({ label, title, note }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-ink-5">{label}</p>
        <h2 className="mt-1 text-2xl leading-8 font-bold text-ink-1">{title}</h2>
      </div>
      {note && <p className="text-sm text-ink-5">{note}</p>}
    </div>
  );
}

// 페이지 넘기기: 알약 한 줄 ‹ 1 2 3 ›
function Pagination({ page, onChange }) {
  const pages = Array.from({ length: MAX_PAGES }, (_, i) => i + 1);
  const arrow = "flex size-10 items-center justify-center rounded-full transition-colors";
  return (
    <nav aria-label="페이지" className="mt-12 flex justify-center">
      <div className="inline-flex items-center gap-1 rounded-full bg-surface p-1.5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border">
        <button
          type="button"
          aria-label="이전 페이지"
          disabled={page === 1}
          onClick={() => onChange(page - 1)}
          className={`${arrow} ${page === 1 ? "cursor-default text-ink-7" : "cursor-pointer text-ink-1 hover:bg-surface-soft"}`}
        >
          ‹
        </button>
        {pages.map((n) => (
          <button
            key={n}
            type="button"
            aria-current={n === page ? "page" : undefined}
            onClick={() => onChange(n)}
            className={`${arrow} cursor-pointer text-base ${n === page ? "bg-[#1c1c1e] font-bold text-white shadow-md" : "text-ink-2 hover:bg-surface-soft"}`}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          aria-label="다음 페이지"
          disabled={page === MAX_PAGES}
          onClick={() => onChange(page + 1)}
          className={`${arrow} ${page === MAX_PAGES ? "cursor-default text-ink-7" : "cursor-pointer text-ink-1 hover:bg-surface-soft"}`}
        >
          ›
        </button>
      </div>
    </nav>
  );
}

// 로딩 모양: 큰 카드·차트 행과 같은 크기라 로딩이 끝나도 레이아웃이 튀지 않는다.
function FeaturedSkeleton() {
  return <Skeleton className="h-[340px] w-full rounded-3xl" />;
}
function RowSkeleton() {
  return (
    <article aria-hidden="true" className="flex items-center gap-4 rounded-2xl bg-surface p-3 pr-4 ring-1 ring-border">
      <Skeleton className="h-7 w-11 rounded-md" />
      <Skeleton className="aspect-video w-[128px] shrink-0 rounded-xl" />
      <div className="flex-1">
        <Skeleton className="h-[18px] w-[55%] rounded-md" />
        <Skeleton className="mt-2 h-4 w-[30%] rounded-full" />
      </div>
    </article>
  );
}

// 트렌드 페이지: 오늘의 급상승 상품을 9개씩 페이지로 넘겨 보여준다. (1페이지 맨 위 1~3위는 큰 카드)
export default function TrendingPage() {
  const [page, setPage] = useState(1);
  const { savedIds, onToggle, feedbackProps } = useCandidateSave();
  const [ids, setIds] = useState(null); // 전체 칸에 들어갈 상품 id (최대 27개)
  const [, bump] = useState(0); // 캐시가 채워지면 다시 그리기 위한 신호
  const cache = useRef(new Map()); // 상품 id → 카드 데이터 (한 번 불러온 페이지는 다시 안 부른다)
  const rankInfo = useRef(new Map()); // 상품 id → { rank, delta } (급상승 순위와 어제 대비 변화)
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다
  const [stats, setStats] = useState(null); // 집계 요약 { total, up, down } (순위가 매겨진 상품 수, 어제보다 오른/내린 상품 수)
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

  // 전체 상품 id 정하기: 노출 대상 상품 전부의 분석(신호 그래프)을 받아 급상승 순위를 매긴다.
  // 일부 상품의 분석이 실패해도 나머지로 순위를 만들고, 실패한 상품은 순위 없이 맨 뒤에 둔다.
  useEffect(() => {
    let alive = true;
    loadSupportedKeywords()
      .then(async (list) => {
        const all = list.map((k) => k.keywordId).slice(0, PAGE_SIZE * MAX_PAGES);
        const results = await Promise.allSettled(all.map((id) => api.getAnalysis(id, 3)));
        const rows = all.map((id, n) => ({
          id,
          ...(results[n].status === "fulfilled" ? growthOf(results[n].value) : { today: null, prev: null }),
        }));
        const { order, info } = rankByGrowth(rows);
        if (!alive) return;
        rankInfo.current = info;
        const ranked = [...info.values()].filter((v) => v.rank != null);
        setStats({ total: ranked.length, up: ranked.filter((v) => v.delta > 0).length, down: ranked.filter((v) => v.delta < 0).length });
        setIds(order);
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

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
          cache.current.set(
            id,
            item ? { ...item, videoId: videos[n]?.videos?.[0]?.videoId ?? null, rank: rankInfo.current.get(id)?.rank ?? null, rankDelta: rankInfo.current.get(id)?.delta ?? null } : null,
          );
        });
        bump((v) => v + 1);
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [ids, page, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // 1페이지는 앞 3칸이 큰 카드, 나머지는 차트 행
  const hasFeatured = page === 1;
  const slot = (i) => (pageIds[i] != null ? cache.current.get(pageIds[i]) : null);
  const featuredSlots = hasFeatured ? Array.from({ length: FEATURED }, (_, i) => i) : [];
  const rowSlots = Array.from({ length: PAGE_SIZE }, (_, i) => i).filter((i) => !(hasFeatured && i < FEATURED));
  const rowFrom = (page - 1) * PAGE_SIZE + (hasFeatured ? FEATURED : 0) + 1;
  const rowTo = page * PAGE_SIZE;

  return (
    <>
      {/* 머리글: LIVE 표시 + 큰 제목 + 설명 + 집계 요약 */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full bg-ink-1 px-3 py-1 text-xs leading-none font-bold tracking-[0.12em] text-white">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-rise opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-rise" />
            </span>
            LIVE
          </span>
          {asOfText && <span className="text-sm leading-5 text-ink-5 tabular-nums">{asOfText}</span>}
        </div>
        <h1 className="mt-4 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">오늘의 급상승 트렌드</h1>
        <p className="mt-3 text-base leading-6 text-ink-4">유튜브·검색·쇼핑 반응이 최근 가장 크게 오른 순서예요.</p>
        {stats && stats.total > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2.5 text-sm">
            <li className="rounded-full bg-surface px-4 py-1.5 text-ink-3 ring-1 ring-border">
              집계 상품 <b className="font-bold text-ink-1 tabular-nums">{stats.total}</b>개
            </li>
            <li className="rounded-full bg-surface px-4 py-1.5 text-ink-3 ring-1 ring-border">
              어제보다 순위 상승 <b className="font-bold text-rise tabular-nums">{stats.up}</b>
            </li>
            <li className="rounded-full bg-surface px-4 py-1.5 text-ink-3 ring-1 ring-border">
              순위 하락 <b className="font-bold text-fall tabular-nums">{stats.down}</b>
            </li>
          </ul>
        )}
      </div>

      {status === "error" && (
        <div className="mt-[18px] flex flex-col items-start gap-3">
          <p className="text-sm text-ink-5">트렌드 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <Button onClick={() => setReloadKey((k) => k + 1)} className="px-5">
            다시 시도
          </Button>
        </div>
      )}

      <div aria-busy={status === "loading"} className="mt-9">
        {status === "loading" ? (
          <>
            <p role="status" className="sr-only">
              트렌드 데이터를 불러오는 중이에요
            </p>
            {hasFeatured && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {featuredSlots.map((i) => (
                  <FeaturedSkeleton key={i} />
                ))}
              </div>
            )}
            <div className={`${hasFeatured ? "mt-10" : ""} grid grid-cols-1 gap-3 xl:grid-cols-2`}>
              {rowSlots.map((i) => (
                <RowSkeleton key={i} />
              ))}
            </div>
          </>
        ) : (
          <>
            {hasFeatured && (
              <section>
                <SectionHead label="TOP 3" title="지금 가장 뜨는 상품" />
                <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {featuredSlots.map((i) => {
                    const item = slot(i);
                    return (
                      <Reveal key={item ? item.keywordId : `f-${page}-${i}`} delay={i * 120}>
                        {item ? <FeaturedCard item={item} saved={savedIds.includes(item.keywordId)} onToggle={onToggle} /> : <PlaceholderFeatured />}
                      </Reveal>
                    );
                  })}
                </div>
              </section>
            )}
            <section className={hasFeatured ? "mt-12" : ""}>
              <SectionHead label="RANKING" title={`${rowFrom}위 – ${rowTo}위`} note="눌러서 상세 리포트 보기" />
              <div className="mt-5 grid grid-cols-1 gap-3 xl:grid-cols-2">
                {rowSlots.map((i, n) => {
                  const item = slot(i);
                  return (
                    <Reveal key={item ? item.keywordId : `r-${page}-${i}`} delay={n * 70}>
                      {item ? <ChartRow item={item} saved={savedIds.includes(item.keywordId)} onToggle={onToggle} /> : <PlaceholderRow />}
                    </Reveal>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>

      <Pagination page={page} onChange={setPage} />
      <SaveFeedback {...feedbackProps} />
    </>
  );
}
