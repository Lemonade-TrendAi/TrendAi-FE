import { useEffect, useState } from "react";
import useCandidates from "@/hooks/useCandidates";
import useSavedFeed from "@/hooks/useSavedFeed";

// 오늘 뜨는 상품의 저장 아이콘 공통 동작.
//  - 분석 번호(keywordId)가 있는 시즌 상품 → 관심상품 보드 후보에 넣고 뺀다 (가득 차면 저장 목록 팝업)
//  - 분석 번호가 없는 피드 상품 → 따로 저장해 두고 관심상품 페이지의 "저장한 오늘 뜨는 상품"에서 본다
// feedbackProps는 <SaveFeedback />에 그대로 넘긴다.
export default function useFeedSave() {
  const { ids, toggle, remove } = useCandidates();
  const feed = useSavedFeed();
  const [fullOpen, setFullOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const isSaved = (item) => (item.keywordId != null ? ids.includes(item.keywordId) : feed.has(item.productKey));

  const onToggle = (item) => {
    const was = isSaved(item);
    if (item.keywordId != null) {
      if (!toggle(item.keywordId)) return setFullOpen(true);
      setNotice(was ? "관심상품에서 뺐어요." : "관심상품에 저장했어요.");
    } else {
      feed.toggle(item);
      setNotice(was ? "저장 목록에서 뺐어요." : "저장했어요. 관심상품 페이지에서 볼 수 있어요.");
    }
  };

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(t);
  }, [notice]);

  return {
    isSaved,
    onToggle,
    feedbackProps: { savedIds: ids, remove, fullOpen, onClose: () => setFullOpen(false), notice },
  };
}
