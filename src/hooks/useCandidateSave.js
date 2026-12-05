import { useEffect, useState } from "react";
import useCandidates from "@/hooks/useCandidates";

// 상품 카드의 저장 아이콘 공통 동작: 후보 보드(마이페이지)에 넣고 뺀다.
// 가득 차서 못 넣으면 저장 목록 팝업(fullOpen)을 열고, 넣고 뺄 때는 잠깐 알림(notice)을 띄운다.
// feedbackProps는 <SaveFeedback />에 그대로 넘긴다.
export default function useCandidateSave() {
  const { ids: savedIds, toggle, remove } = useCandidates();
  const [fullOpen, setFullOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const onToggle = (id) => {
    const wasSaved = savedIds.includes(id);
    const ok = toggle(id);
    if (!ok) return setFullOpen(true);
    setNotice(wasSaved ? "후보 보드에서 뺐어요." : "후보 보드에 저장했어요.");
  };

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(t);
  }, [notice]);

  return {
    savedIds,
    onToggle,
    feedbackProps: { savedIds, remove, fullOpen, onClose: () => setFullOpen(false), notice },
  };
}
