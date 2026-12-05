import Card from "@/components/common/Card";
import packageIcon from "@/assets/icons/package.svg";
import timerIcon from "@/assets/icons/timer.svg";
import { getSupplyLabel } from "@/constants/orderSettings";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";

// 상세 페이지 오른쪽 카드: 지금 쓰는 발주 조건(공급 방식, 판매 준비 기간)과 "설정 변경" 버튼.
// 왼쪽 상품 카드(KeywordHeader)와 같은 줄에 놓이고, 높이는 옆 카드에 맞춰 늘어난다.
export default function OrderSettingsCard({ className = "" }) {
  const { settings, openModal } = useOrderSettings();

  return (
    <Card className={`flex flex-col justify-between gap-5 p-[23px] ${className}`}>
      <div>
        <p className="text-xs leading-[1.5] text-ink-5">발주 조건</p>
        <dl className="mt-4 flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <img src={packageIcon} alt="" className="mt-0.5 size-[18px] shrink-0" />
            <div>
              <dt className="text-xs leading-[1.5] text-ink-5">공급 방식</dt>
              <dd className="mt-0.5 text-base leading-[1.4] font-bold text-ink-1">{getSupplyLabel(settings)}</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <img src={timerIcon} alt="" className="mt-0.5 size-[18px] shrink-0" />
            <div>
              <dt className="text-xs leading-[1.5] text-ink-5">판매 준비 기간</dt>
              <dd className="mt-0.5 text-base leading-[1.4] font-bold text-ink-1">{settings.prepDays}일</dd>
            </div>
          </div>
        </dl>
      </div>
      <button
        type="button"
        onClick={openModal}
        className="h-10 w-full cursor-pointer rounded-lg bg-primary text-sm font-bold text-white transition-colors hover:brightness-90 print:hidden"
      >
        설정 변경
      </button>
    </Card>
  );
}
