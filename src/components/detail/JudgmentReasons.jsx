import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton from "@/components/common/Skeleton";

// 발주 판단 근거 요약: 01, 02, 03 번호 목록 (백엔드 문장 앞의 "1. " 번호는 떼어낸다)
// loading: 번호 원과 근거 문장 3줄(Figma: 너비 91%, 77%, 82%)만 회색 블록으로 비운다.
const SKELETON_LINE_WIDTHS = ["w-[91%]", "w-[77%]", "w-[82%]"];

export default function JudgmentReasons({ reasons, loading = false }) {
  if (loading) {
    return (
      <Card className="px-[23px] pt-[23px] pb-7" aria-busy="true">
        <SectionTitle title="발주 판단 근거 요약" />
        <div className="mt-5 flex flex-col gap-[19px]">
          {SKELETON_LINE_WIDTHS.map((width) => (
            <div key={width} className="flex items-start gap-3">
              <Skeleton className="size-7 shrink-0 rounded-[14px]" />
              <div className="flex-1">
                <Skeleton className={`mt-[7px] h-3.5 rounded ${width}`} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="px-[23px] pt-[23px] pb-7">
      <SectionTitle title="발주 판단 근거 요약" />
      <ol className="mt-5 flex flex-col gap-[19px]">
        {reasons.map((reason, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-[14px] bg-primary text-xs leading-[1.5] font-bold text-white">
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="text-sm leading-[1.6] text-ink-2">{reason.replace(/^\d+\.\s*/, "")}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
