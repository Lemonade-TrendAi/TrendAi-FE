import { useEffect } from "react";

// 모달 틀: 어두운 배경 + 흰 상자 + 제목 + × 닫기. 안쪽 내용은 children으로 받는다.
export default function Modal({ open, onClose, title, description, children }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-[480px] max-w-full rounded-2xl bg-white px-7 pt-6 pb-6 shadow-[0px_8px_16px_rgba(0,0,0,0.12)]"
      >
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
        {children}
      </div>
    </div>
  );
}
