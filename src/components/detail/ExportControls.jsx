import { useState } from "react";

// 상세 분석 리포트 내보내기: 이미지로 저장(html2canvas) / 인쇄(브라우저 인쇄 — "PDF로 저장"도 여기서 가능)
export default function ExportControls({ targetRef, fileName }) {
  const [saving, setSaving] = useState(false);

  const saveImage = async () => {
    if (!targetRef.current || saving) return;
    setSaving(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(targetRef.current, { backgroundColor: "#ffffff", scale: 2 });
      const link = document.createElement("a");
      link.download = `${fileName}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      alert("이미지 저장에 실패했어요. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={saveImage}
        disabled={saving}
        className="flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink-2 transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? "저장 중..." : "이미지로 저장"}
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="flex h-9 cursor-pointer items-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink-2 transition-colors hover:bg-bg"
      >
        인쇄
      </button>
    </div>
  );
}
