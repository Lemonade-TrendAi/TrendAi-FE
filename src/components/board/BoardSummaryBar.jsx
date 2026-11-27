import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { SUPPLY_OPTIONS, getSupplyLabel } from "@/constants/orderSettings";

// 발주 조건 바 (연한 파랑): 공급 방식 · 판매 준비 기간 · 총 소요 기간 · 설정 변경 (→ 발주 설정 모달)
export default function BoardSummaryBar() {
  const { settings, openModal } = useOrderSettings();
  const option = SUPPLY_OPTIONS.find((o) => o.type === settings.supplyType);
  const leadDays = settings.supplyType === "CUSTOM" ? settings.customDays : (option?.days ?? 0);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[10px] bg-bd-bar px-5 py-[18px] whitespace-nowrap">
      <p className="text-sm leading-[22px] font-medium text-bd-bar-text">공급 방식: {getSupplyLabel(settings)}</p>
      <span aria-hidden="true" className="text-base leading-[25px] text-bd-bar-sep">
        │
      </span>
      <p className="text-sm leading-[22px] font-medium text-bd-bar-text">판매 준비 기간: {settings.prepDays}일</p>
      <p className="text-[13px] leading-5 text-bd-bar-sub">총 소요 기간 {leadDays + settings.prepDays}일</p>
      <button
        type="button"
        onClick={openModal}
        className="cursor-pointer text-[13px] leading-5 font-bold text-bd-bar-link"
      >
        설정 변경 →
      </button>
    </div>
  );
}
