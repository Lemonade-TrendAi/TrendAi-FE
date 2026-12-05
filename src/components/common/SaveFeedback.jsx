import Modal from "@/components/common/Modal";
import { PRODUCT_CATALOG } from "@/constants/products";
import { MAX_CANDIDATES } from "@/utils/boardRules";

// 저장 아이콘을 눌렀을 때 보이는 것: 가득 찼을 때의 저장 목록 팝업(저장 해제 가능) + 아래쪽 짧은 알림
export default function SaveFeedback({ savedIds, remove, fullOpen, onClose, notice }) {
  return (
    <>
      <Modal
        open={fullOpen}
        onClose={onClose}
        title="저장 공간이 가득 찼어요"
        description={`후보는 최대 ${MAX_CANDIDATES}개까지 저장할 수 있어요.`}
      >
        <ul className="mt-5 max-h-[50vh] divide-y divide-divider overflow-y-auto">
          {savedIds.map((id, i) => {
            const item = PRODUCT_CATALOG.find((p) => p.keywordId === id);
            return (
              <li key={id} className="flex items-center gap-3 py-1.5">
                <span className="w-6 shrink-0 text-base font-bold text-ink-5 tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-base font-bold text-ink-1">{item?.name ?? `상품 ${id}`}</span>
                <button
                  type="button"
                  onClick={() => remove(id)}
                  aria-label={`${item?.name ?? "상품"} 저장 해제`}
                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-ink-1 transition hover:scale-110"
                >
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <path d="M6 3h12v18l-6-4-6 4z" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
        {savedIds.length === 0 && <p className="mt-5 text-center text-sm text-ink-5">저장된 상품이 없어요.</p>}
        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-11 w-full cursor-pointer rounded-full bg-[#1c1c1e] text-sm font-bold text-white transition-colors hover:bg-black"
        >
          {savedIds.length < MAX_CANDIDATES ? "저장" : "닫기"}
        </button>
      </Modal>

      {notice && (
        <div role="status" className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1c1c1e] px-6 py-3 text-sm text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  );
}
