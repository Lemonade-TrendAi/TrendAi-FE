import Card from "@/components/common/Card";
import Skeleton from "@/components/common/Skeleton";
import SupplyDurationBars from "@/components/detail/SupplyDurationBars";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { VERDICT_STYLE } from "@/constants/ui";
import { AIR_BANNED_MESSAGE, evaluateItem, verdictOf } from "@/utils/boardRules";
import { formatMonthDay } from "@/utils/format";

// 발주 판단 요약: 공급 방식별 소요 기간 | 판정
// "예상 정점까지 남은 일수"(peakDaysLeft, V1)는 새 판정(V2, 곡선)과 다른 모델이라
// 같이 보여주면 서로 모순돼 보일 수 있어 아예 빼고, V2 기준인 발주 마감일만 보여준다.
// loading: 불러오는 중. 라벨은 그대로 두고 공급 방식별 일수/막대, 판정 박스만 회색 블록으로 비운다.
export default function OrderSummary({ analysis, loading = false }) {
  const { settings } = useOrderSettings();

  if (loading) {
    return (
      <Card className="grid min-h-[202px] grid-cols-[414fr_1px_346fr]" aria-busy="true">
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
    <Card className="grid min-h-[202px] grid-cols-[414fr_1px_346fr]">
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
        {/* 추천 공급 방식으로 이 날짜까지 발주하면 계속 "가능" 상태로 남는다 (V2, 곡선 기준 — 없으면 숨김) */}
        {orderDeadline && (
          <p className="mt-2 px-4 text-center text-xs leading-[1.5] text-ink-5">
            <span className="font-bold text-ink-2">{formatMonthDay(orderDeadline)}</span>까지 발주하면 계속 가능해요
          </p>
        )}
      </div>
    </Card>
  );
}
