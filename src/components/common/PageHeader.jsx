import packageIcon from "@/assets/icons/package.svg";
import timerIcon from "@/assets/icons/timer.svg";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { getSupplyLabel } from "@/constants/orderSettings";

// 본문 맨 위: "워크스페이스 / 홈" 경로 + 발주 조건 요약 바 (설정 변경 → 모달 열기)
export default function PageHeader({ pageName }) {
  const { settings, openModal } = useOrderSettings();

  return (
    <header>
      <p className="text-[13px] leading-5 whitespace-pre text-ink-5">{`워크스페이스  /  ${pageName}`}</p>
      <div className="mt-7 flex h-12 items-center rounded-[10px] border border-border bg-white pr-[27px] pl-[19px] text-sm leading-[21px] text-ink-2">
        <div className="flex w-[400px] shrink-0 items-center gap-2.5">
          <img src={packageIcon} alt="" className="size-[18px]" />
          <span>공급 방식: {getSupplyLabel(settings)}</span>
        </div>
        <div className="h-[18px] w-px bg-border" />
        <div className="ml-[25px] flex items-center gap-2.5">
          <img src={timerIcon} alt="" className="size-[18px]" />
          <span>판매 준비 기간: {settings.prepDays}일</span>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="ml-auto cursor-pointer text-primary underline underline-offset-[from-font]"
        >
          설정 변경
        </button>
      </div>
    </header>
  );
}
