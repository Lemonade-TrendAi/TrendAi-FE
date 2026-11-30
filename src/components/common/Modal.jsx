import { useEffect } from "react";

// 모달 틀: 어두운 배경 + 흰 상자 + 제목 + × 닫기. 안쪽 내용은 children으로 받는다.
//  bare        : true면 제목/× 없이 상자만 그린다 (제목과 닫기를 직접 그리는 큰 모달용)
//  boxClassName: 상자의 크기와 모양을 직접 정한다 (없으면 기본 480폭 상자)
export default function Modal({ open, onClose, title, description, bare = false, boxClassName, children }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex overflow-y-auto bg-black/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`m-auto ${
          boxClassName ?? "w-[480px] max-w-full rounded-2xl bg-surface px-7 pt-6 pb-6 shadow-[0px_8px_16px_rgba(0,0,0,0.12)]"
        }`}
      >
        {!bare && (
          <>
            <div className="flex items-start justify-between">
              <h2 className="text-[22px] leading-[33px] font-bold text-ink-1">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="flex size-8 cursor-pointer items-start justify-center text-2xl leading-9 text-ink-5"
              >
                ×
              </button>
            </div>
            {description && <p className="mt-[7px] text-[13px] leading-5 text-ink-5">{description}</p>}
          </>
        )}
        {children}
      </div>
    </div>
  );
}
