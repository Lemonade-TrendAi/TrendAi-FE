import Card from "@/components/common/Card";
import Skeleton from "@/components/common/Skeleton";
import SupplyDurationBars from "@/components/detail/SupplyDurationBars";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { VERDICT } from "@/constants/ui";

// 고정 리드타임 (CLAUDE.md 규칙): 국내 4일 / 항공 10일 / 해운 21일
const FIXED_LEAD_DAYS = { DOMESTIC: 4, AIR: 10, SEA: 21 };
// 항공 불가 사유 (액체/배터리 두 가지는 구분하지 않고 같게 처리)
const AIR_BANNED_REASONS = ["BATTERY_AIR_BANNED", "LIQUID_AIR_BANNED"];
const AIR_BANNED_MESSAGE = "액체/배터리류는 항공 운송이 불가합니다.";

// 단계(stage)별 판정 규칙. marginDays가 null이면 항상 WATCH.
function judge(stage, marginDays) {
  if (marginDays === null) return "WATCH";
  switch (stage) {
    case "LEADING":
      return "WATCH";
    case "SPREADING":
      return marginDays > 0 ? "ORDER_NOW" : "WATCH";
    case "CONVERTING":
      return marginDays > 0 ? "ORDER_NOW" : "TOO_LATE";
    case "SATURATED":
      return "TOO_LATE";
    default:
      return "WATCH";
  }
}

// 여유일 문구: 0일 이하는 "부족"으로 보고, 0일은 "여유 없음"
function marginText(marginDays) {
  if (marginDays > 0) return `${marginDays}일 여유`;
  if (marginDays === 0) return "여유 없음";
  return `${-marginDays}일 부족`;
}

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

  const { stage, peakDaysLeft, bestOption } = analysis;
  const supplyOptions = analysis.supplyOptions ?? [];
  const peakDays = peakDaysLeft?.used ?? null;

  // 항공이 불가한 상품이면, 설정이 항공이어도 이 화면에서만 해운으로 계산한다 (저장된 설정은 그대로)
  const airBanned = supplyOptions.some((o) => o.supplyType === "AIR" && AIR_BANNED_REASONS.includes(o.unavailableReason));
  const switchedToSea = settings.supplyType === "AIR" && airBanned;
  const supplyType = switchedToSea ? "SEA" : settings.supplyType;

  // 직접 입력(CUSTOM)은 API를 다시 부르지 않고, 응답의 peakDaysLeft.used로 여유일을 바로 계산한다
  const leadDays =
    supplyType === "CUSTOM"
      ? settings.customDays
      : (supplyOptions.find((o) => o.supplyType === supplyType)?.leadDays ?? FIXED_LEAD_DAYS[supplyType] ?? 0);
  const totalDays = leadDays + settings.prepDays;
  const marginDays = peakDays === null ? null : peakDays - totalDays;

  const verdict = VERDICT[judge(stage, marginDays)];

  return (
    <Card className="grid min-h-[202px] grid-cols-[393fr_1px_414fr_1px_346fr]">
      <div className="p-[23px]">
        <p className="text-xs leading-[1.5] text-ink-5">예상 정점까지 남은 일수</p>
        <p className="mt-2 text-2xl leading-[1.5] font-bold text-ink-1">{peakDays === null ? "-" : `${peakDays}일 뒤`}</p>
        <p className="mt-[19px] text-xs leading-[1.5] text-ink-note">
          {marginDays === null
            ? "예상 정점을 아직 계산할 수 없어요"
            : `소요 기간 ${totalDays}일(공급 ${leadDays}일 + 준비 ${settings.prepDays}일) 대비 ${marginText(marginDays)}`}
        </p>
      </div>

      <div className="my-[23px] bg-divider" />

      <div className="py-[23px] pl-[23px]">
        <p className="text-xs leading-[1.5] text-ink-5">공급 방식별 소요 기간</p>
        <SupplyDurationBars options={supplyOptions} selectedType={supplyType} />
        {switchedToSea && <p className="mt-2 text-xs leading-[1.5] text-danger">{AIR_BANNED_MESSAGE}</p>}
      </div>

      <div className="my-[23px] bg-divider" />

      <div className="flex flex-col items-center justify-center">
        <div className={`rounded-[10px] px-6 py-3 text-lg leading-[1.5] font-bold ${verdict.boxClassName}`}>
          {verdict.label}
        </div>
        <p className={`mt-[13px] text-xs leading-[1.5] ${verdict.noteClassName}`}>{verdict.note}</p>
      </div>
    </Card>
  );
}
