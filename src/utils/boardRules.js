// 후보 보드의 발주 판정 규칙 (CLAUDE.md "비즈니스 로직 및 API 확정 규칙")

export const MAX_CANDIDATES = 10;

const FIXED_LEAD_DAYS = { DOMESTIC: 4, AIR: 10, SEA: 21 };
// 항공 불가 사유 (액체/배터리 두 가지는 구분하지 않고 같게 처리)
const AIR_BANNED_REASONS = ["BATTERY_AIR_BANNED", "LIQUID_AIR_BANNED"];
export const AIR_BANNED_MESSAGE = "액체/배터리류는 항공 운송이 불가합니다.";

const JUDGMENT_ORDER = { ORDER_NOW: 0, WATCH: 1, TOO_LATE: 2 };

// 단계(stage)별 판정. 여유일이 null이면 항상 WATCH.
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

// 내 발주 설정으로 상품 하나를 계산한다. API를 다시 부르지 않고 peakDaysLeft.used로 프론트에서 직접 계산한다.
//  - 설정이 항공인데 항공 불가 상품이면 이 화면에서만 해운 기준으로 계산 (저장된 설정은 그대로)
//  - 직접 입력(CUSTOM)은 입력한 일수를 리드타임으로 사용
export function evaluateItem(item, settings) {
  const options = item.supplyOptions ?? [];
  const airBanned = options.some((o) => o.supplyType === "AIR" && AIR_BANNED_REASONS.includes(o.unavailableReason));
  const switchedToSea = settings.supplyType === "AIR" && airBanned;
  const supplyType = switchedToSea ? "SEA" : settings.supplyType;

  const leadDays =
    supplyType === "CUSTOM"
      ? settings.customDays
      : (options.find((o) => o.supplyType === supplyType)?.leadDays ?? FIXED_LEAD_DAYS[supplyType] ?? 0);

  const used = item.peakDaysLeft?.used ?? null;
  const marginDays = used === null ? null : used - (leadDays + settings.prepDays);

  return { supplyType, leadDays, used, marginDays, switchedToSea, judgment: judge(item.stage, marginDays) };
}

// 여유일 문구: 0일 이하는 부족으로 보고, 0일은 "여유 없음", null은 "-"
export function marginText(marginDays) {
  if (marginDays === null) return "여유일 -";
  if (marginDays > 0) return `정점까지 ${marginDays}일 여유`;
  if (marginDays === 0) return "여유 없음";
  return `${-marginDays}일 부족`;
}

// 예상 정점: "12일 뒤" / "오늘" / "2일 전 지남" / "-"
export function peakText(used) {
  if (used === null) return "-";
  if (used > 0) return `${used}일 뒤`;
  if (used === 0) return "오늘";
  return `${-used}일 전 지남`;
}

// 발주 마감일(ISO 날짜 문자열). marginDays가 null이면 날짜도 null (아직 정점 미정)
// 문자열을 직접 분해해서 로컬 날짜로만 계산 (new Date(isoString)으로 바로 파싱하면 UTC로 해석되는데
// getDate()/setDate()는 로컬 시간대 기준이라 타임존에 따라 하루 어긋날 수 있어서 이렇게 피한다)
export function deadlineDate(dataAsOf, marginDays) {
  if (marginDays === null) return null;
  const [y, m, d] = dataAsOf.split("-").map(Number);
  const date = new Date(y, m - 1, d + marginDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// 정렬: score(트렌드 지수 높은 순) / judgment(검토→관찰→늦음) / peak(남은 일수 적은 순, 지났거나 null은 맨 뒤)
export function sortRows(rows, sortKey) {
  const copy = [...rows];
  if (sortKey === "judgment") {
    return copy.sort((a, b) => JUDGMENT_ORDER[a.ev.judgment] - JUDGMENT_ORDER[b.ev.judgment]);
  }
  if (sortKey === "peak") {
    const key = (r) => (r.ev.used === null || r.ev.used < 0 ? Infinity : r.ev.used);
    return copy.sort((a, b) => key(a) - key(b));
  }
  return copy.sort((a, b) => (b.item.trendScore ?? 0) - (a.item.trendScore ?? 0));
}
