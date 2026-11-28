import Skeleton from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { SUPPLY_COLOR } from "@/constants/ui";

// 공급 방식별 소요 기간 막대. 가장 긴 기간(21일)을 트랙 전체로 두고 일수에 비례해 채운다.
// 내가 발주 설정에서 고른 공급 방식은 이름을 굵게 표시한다.
// loading: 공급 방식 이름(국내 도매/항공/해운)은 그대로, 일수와 막대만 회색 블록으로 비운다.
export default function SupplyDurationBars({ options, selectedType, loading = false }) {
  if (loading) {
    return (
      <div className="mt-[11px] flex w-[304px] max-w-full flex-col gap-2.5">
        {SUPPLY_OPTIONS.filter((o) => o.type !== "CUSTOM").map(({ type, label }) => (
          <div key={type}>
            <div className="flex items-center justify-between text-[13px] leading-[1.5]">
              <span className="text-ink-2">{label}</span>
              <Skeleton className="h-3.5 w-8 rounded" />
            </div>
            <Skeleton className="mt-1.5 h-1 rounded-sm" />
          </div>
        ))}
      </div>
    );
  }
  if (!options?.length) return <p className="mt-[11px] text-xs text-ink-5">공급 방식 정보가 아직 없어요.</p>;
  const maxDays = Math.max(...options.map((o) => o.leadDays));

  return (
    <div className="mt-[11px] flex w-[304px] max-w-full flex-col gap-2.5">
      {options.map(({ supplyType, leadDays }) => {
        const label = SUPPLY_OPTIONS.find((o) => o.type === supplyType)?.label ?? supplyType;
        const color = SUPPLY_COLOR[supplyType];
        return (
          <div key={supplyType}>
            <div className="flex items-center justify-between text-[13px] leading-[1.5]">
              <span className={`text-ink-2 ${supplyType === selectedType ? "font-bold" : ""}`}>{label}</span>
              <span className={`font-bold ${color.text}`}>{leadDays}일</span>
            </div>
            <div className="mt-1.5 h-1 rounded-sm bg-track">
              <div className={`h-full rounded-sm ${color.bar}`} style={{ width: `${(leadDays / maxDays) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
