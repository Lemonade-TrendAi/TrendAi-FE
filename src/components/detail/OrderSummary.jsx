import Card from "@/components/common/Card";
import Skeleton from "@/components/common/Skeleton";
import SupplyDurationBars from "@/components/detail/SupplyDurationBars";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { VERDICT_STYLE } from "@/constants/ui";
import { AIR_BANNED_MESSAGE, evaluateItem, peakText, verdictOf } from "@/utils/boardRules";
import { formatMonthDay } from "@/utils/format";

// 발주 판단 요약 3칸: 정점까지 남은 일수 | 공급 방식별 소요 기간 | 판정
// loading: 불러오는 중. 라벨은 그대로 두고 예상 정점 값, 공급 방식별 일수/막대, 판정 박스만 회색 블록으로 비운다.
export default function OrderSummary({ analysis, loading = false }) {
  const { settings } = useOrderSettings();

  if (loading) {
    return (
      <Card className="grid min-h-[202px] grid-cols-[393fr_1px_414fr_1px_346fr]" aria-busy="true">
        <div className="p-[23px]">
          <p className="text-xs leading-[1.5] text-ink-5">예상 정점까지 남은 일수</p>
          <Skeleton className="mt-2 h-9 w-[100px] rounded-md" />
          <Skeleton className="mt-[23px] h-3 w-[280px] max-w-full rounded" />
        </div>

        <div className="my-[23px] bg-divider" />

        <div className="py-[23px] pl-[23px]">
          <p className="text-xs leading-[1.5] text-ink-5">공급 방식별 소요 기간</p>
          <SupplyDurationBars loading />
        </div>

        <div className="my-[23px] bg-divider" />

        <div className="flex flex-col items-center justify-center">
          <Skeleton className="h-[51px] w-[140px] rounded-[10px]" />
          <Skeleton className="mt-[13px] h-3 w-[150px] rounded" />
        </div>
      </Card>
    );
  }

  const supplyOptions = analysis.supplyOptions ?? [];
  // 판정은 서버가 공급 방식별로 계산해서 내려준다. 내 설정에 맞는 것을 고른다 (항공 불가 상품은 해운으로 바꿔 읽는다)
  const ev = evaluateItem(analysis, settings);
  const verdict = verdictOf(ev);
  const style = VERDICT_STYLE[ev.judgment] ?? VERDICT_STYLE.UNKNOWN;
  const orderDeadline = analysis.keyDates?.orderDeadline ?? null;

  return (
    <Card className="grid min-h-[202px] grid-cols-[393fr_1px_414fr_1px_346fr]">
      <div className="p-[23px]">
        <p className="text-xs leading-[1.5] text-ink-5">예상 정점까지 남은 일수</p>
        <p className="mt-2 text-2xl leading-[1.5] font-bold text-ink-1">{ev.used === null ? "-" : peakText(ev.used)}</p>
        <p className="mt-[19px] text-xs leading-[1.5] text-ink-note">
          {ev.used === null
            ? "예상 정점을 아직 계산할 수 없어요"
            : `소요 기간 ${ev.leadDays + settings.prepDays}일(공급 ${ev.leadDays}일 + 준비 ${settings.prepDays}일)`}
        </p>
        {/* 추천 공급 방식으로 이 날짜까지 발주하면 계속 "가능" 상태로 남는다 (서버가 곡선으로 계산, 없으면 숨김) */}
        {orderDeadline && (
          <p className="mt-1.5 text-xs leading-[1.5] text-ink-note">
            추천 방식으로 <span className="font-bold text-ink-2">{formatMonthDay(orderDeadline)}</span>까지 발주하면 계속 가능해요
          </p>
        )}
      </div>

      <div className="my-[23px] bg-divider" />

      <div className="py-[23px] pl-[23px]">
        <p className="text-xs leading-[1.5] text-ink-5">공급 방식별 소요 기간</p>
        <SupplyDurationBars options={supplyOptions} selectedType={ev.supplyType} />
        {ev.switchedToSea && <p className="mt-2 text-xs leading-[1.5] text-danger">{AIR_BANNED_MESSAGE}</p>}
      </div>

      <div className="my-[23px] bg-divider" />

      <div className="flex flex-col items-center justify-center">
        <div className={`rounded-[10px] px-6 py-3 text-lg leading-[1.5] font-bold ${style.boxClassName}`}>
          {verdict.label}
        </div>
        <p className={`mt-[13px] px-4 text-center text-xs leading-[1.5] ${style.noteClassName}`}>{verdict.note}</p>
      </div>
    </Card>
  );
}
