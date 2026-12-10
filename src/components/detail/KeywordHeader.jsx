import BookmarkButton from "@/components/common/BookmarkButton";
import Card from "@/components/common/Card";
import SaveFeedback from "@/components/common/SaveFeedback";
import Skeleton from "@/components/common/Skeleton";
import { PRODUCT_IMAGES } from "@/constants/productImages";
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
      <BookmarkButton saved={savedIds.includes(keywordId)} name={name} onClick={() => onToggle(keywordId)} className="absolute top-3 right-3 z-10" />
      <SaveFeedback {...feedbackProps} />
    </>
  );
  const desc = PRODUCT_CATALOG.find((p) => p.keywordId === keywordId)?.desc;
  const descBox = desc && (
    <p className="min-w-0 shrink-0 self-center text-xl leading-[1.6] whitespace-pre-line text-ink-3 md:w-[420px]">{desc}</p>
  );
  if (loading) {
    return (
      <Card className="relative flex justify-between p-[23px] overflow-x-auto" aria-busy="true">
        <div className="flex items-center gap-8">
          <div className="shrink-0 pt-[11px]">
            <Skeleton className="h-[26px] w-20 rounded-md" />
            <div className="relative -top-[10px] mt-[15px] flex items-center">
              {knownName ? (
                <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">{knownName}</h1>
              ) : (
                <Skeleton className="h-8 w-[120px] rounded-md" />
              )}
            </div>
          </div>
          {image && <img src={image} alt="" className="h-[240px] w-auto max-w-[540px] object-contain" />}
        </div>
        {descBox}
        {knownName && bookmark(knownName)}
      </Card>
    );
  }

  const { name, category } = analysis;

  return (
    <Card className="relative flex justify-between p-[23px] overflow-x-auto">
      <div className="flex items-center gap-8">
        <div className="shrink-0 pt-[11px]">
          {category && (
            <span className="inline-block rounded-xl bg-tag px-3 py-1 text-xs leading-[1.5] font-bold text-primary">
              {category}
            </span>
          )}
          <div className="relative -top-[10px] mt-[15px] flex items-center">
            <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">{name}</h1>
          </div>
        </div>
        {image && <img src={image} alt="" className="h-[240px] w-auto max-w-[540px] object-contain" />}
      </div>
      {/* 오른쪽: 상품 설명 (판정 결론은 아래 공급 방식 비교 카드에서 본다) */}
      {descBox}
      {bookmark(name)}
    </Card>
  );
}
