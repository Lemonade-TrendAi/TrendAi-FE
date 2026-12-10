import BookmarkButton from "@/components/common/BookmarkButton";
import SaveFeedback from "@/components/common/SaveFeedback";
import Skeleton from "@/components/common/Skeleton";
import { PRODUCT_IMAGES } from "@/constants/productImages";
import { DEFAULT_TINT, PRODUCT_TINTS } from "@/constants/productTints";
import { PRODUCT_CATALOG } from "@/constants/products";
import useCandidateSave from "@/hooks/useCandidateSave";

// 키워드 이름 + 카테고리, 그 오른쪽에 상품 이미지 + (맨 오른쪽) 상품 설명 (상품 목록 페이지와 같은 문구)
// loading: 불러오는 중. 카테고리 같은 값만 회색 블록으로 비운다.
// name: 로딩 중에 알고 있는 상품 이름 (없으면 이름 자리도 회색 블록)
export default function KeywordHeader({ analysis, loading = false, name: knownName, keywordId, timeline, settings }) {
  const { savedIds, onToggle, feedbackProps } = useCandidateSave();
  const image = PRODUCT_IMAGES[keywordId];
  // 오른쪽 위 저장 아이콘: 후보 보드(마이페이지)에 넣고 뺀다 (상품·피드 목록의 저장 아이콘과 같은 동작)
  const bookmark = (name) => (
    <>
      <BookmarkButton saved={savedIds.includes(keywordId)} name={name} onClick={() => onToggle(keywordId)} className="absolute top-4 right-4 z-10" />
      <SaveFeedback {...feedbackProps} />
    </>
  );
  const desc = PRODUCT_CATALOG.find((p) => p.keywordId === keywordId)?.desc;
  const [top, bottom] = PRODUCT_TINTS[keywordId] ?? DEFAULT_TINT;

  // 상품 대표 색으로 칠한 큰 머리 카드: 왼쪽에 분야·이름·설명, 오른쪽에 상품 사진
  const shell = (children) => (
    <section
      className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl p-8 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-black/5 md:flex-row md:items-center md:p-10"
      style={{ background: `linear-gradient(135deg, ${top} 0%, ${bottom} 100%)` }}
      aria-busy={loading || undefined}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -bottom-24 size-[340px] rounded-full bg-white/40 blur-2xl" />
      {children}
    </section>
  );
  const pic = image && (
    <div className="relative flex shrink-0 items-center justify-center md:w-[300px]">
      <div aria-hidden="true" className="absolute size-[220px] rounded-full bg-white/55" />
      <img src={image} alt="" className="relative h-[220px] w-auto max-w-full object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.16)]" />
    </div>
  );
  const textBox = (category, title) => (
    <div className="relative min-w-0 flex-1 pr-10">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold tracking-[0.16em] text-ink-4">PRODUCT</span>
        {category && <span className="rounded-full bg-white/70 px-3 py-1 text-xs leading-[1.5] font-bold text-ink-2 ring-1 ring-black/5">{category}</span>}
      </div>
      <div className="mt-3">{title}</div>
      {desc && <p className="mt-4 max-w-[520px] text-base leading-[1.75] whitespace-pre-line text-ink-3">{desc}</p>}
    </div>
  );

  if (loading) {
    return shell(
      <>
        {textBox(
          null,
          knownName ? <h1 className="text-[36px] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink-1 md:text-[44px]">{knownName}</h1> : <Skeleton className="h-11 w-[200px] rounded-md" />,
        )}
        {pic}
        {knownName && bookmark(knownName)}
      </>,
    );
  }

  const { name, category } = analysis;
  return shell(
    <>
      {textBox(category, <h1 className="text-[36px] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink-1 md:text-[44px]">{name}</h1>)}
      {pic}
      {bookmark(name)}
    </>,
  );
}
