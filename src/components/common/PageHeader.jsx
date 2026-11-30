import packageIcon from "@/assets/icons/package.svg";
import timerIcon from "@/assets/icons/timer.svg";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { getSupplyLabel } from "@/constants/orderSettings";

// 본문 맨 위: "워크스페이스 / 홈" 경로 + 발주 조건 요약 바 (설정 변경 → 모달 열기)
// current를 넘기면 "워크스페이스 / 분석 결과 / 전기요"처럼 마지막 단계가 진하게 붙고, 바와의 간격도 좁아진다.
// hideSummary를 넘기면 발주 조건 요약 바는 그리지 않고 경로만 보여준다 (마지막 단계는 진하게).
export default function PageHeader({ pageName, current, hideSummary = false }) {
  const { settings, openModal } = useOrderSettings();

  if (hideSummary) {
    return (
      <header>
        <p className="text-[13px] leading-5 whitespace-pre text-ink-5">
          {"워크스페이스  /  "}
          <span className="text-ink-2">{pageName}</span>
        </p>
      </header>
    );
  }

  return (
    <header>
      <p className="text-[13px] leading-5 whitespace-pre text-ink-5">
        {`워크스페이스  /  ${pageName}`}
        {current && <span>{"  /  "}<span className="text-ink-2">{current}</span></span>}
      </p>
      <div className={`${current ? "mt-3" : "mt-7"} flex h-auto flex-wrap items-center gap-x-[25px] gap-y-2 rounded-[10px] border border-border bg-surface px-[19px] py-3 text-sm leading-[21px] text-ink-2 md:h-12 md:flex-nowrap md:gap-y-0 md:py-0 md:pr-[27px]`}>
        <div className="flex w-full items-center gap-2.5 md:w-[400px] md:shrink-0">
          <img src={packageIcon} alt="" className="size-[18px]" />
          <span>공급 방식: {getSupplyLabel(settings)}</span>
        </div>
        <div className="hidden h-[18px] w-px bg-border md:block" />
        <div className="flex items-center gap-2.5">
          <img src={timerIcon} alt="" className="size-[18px]" />
          <span>판매 준비 기간: {settings.prepDays}일</span>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="ml-auto flex h-8 shrink-0 cursor-pointer items-center rounded-md bg-primary px-3 text-[13px] leading-5 font-medium text-white transition-colors hover:brightness-90"
        >
          설정 변경
        </button>
      </div>
    </header>
  );
}
