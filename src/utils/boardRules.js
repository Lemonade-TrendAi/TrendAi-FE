// 후보 보드·상세의 발주 판정 규칙 (V2: 판정은 서버가 수요 곡선으로 계산해서 내려준다. 프론트는 고르고 보여주기만 한다)
//  - 판정 6가지: AVAILABLE(가능) / EARLY(시즌 전) / RISKY(위험) / LATE(늦음) / UNKNOWN(판정 불가) / NOT_ALLOWED(사용 불가)
//  - 신뢰도(confidence): SURE / UNSURE. AVAILABLE·LATE에만 붙는다 (그 외에는 null)
//  - 여유일(marginDays)은 항상 null이라 쓰지 않는다. 비율 숫자도 화면에 쓰지 않는다.

export const MAX_CANDIDATES = 10;

const FIXED_LEAD_DAYS = { DOMESTIC: 4, AIR: 10, SEA: 21 };
export const AIR_BANNED_MESSAGE = "액체/배터리류는 항공 운송이 불가합니다.";

// 서버가 아직 예전 판정값(ORDER_NOW 등)을 내려줄 때도 화면이 깨지지 않게 바꿔 읽는다 (V2 배포 전 임시 호환)
const LEGACY_JUDGMENT = { ORDER_NOW: "AVAILABLE", WATCH: "RISKY", TOO_LATE: "LATE" };

const JUDGMENT_ORDER = { AVAILABLE: 0, EARLY: 1, RISKY: 2, UNKNOWN: 3, LATE: 4, NOT_ALLOWED: 5 };

// 서버가 앞으로 또 새 판정 값을 추가해도 화면이 깨지지 않게, 모르는 값은 판정 불가(UNKNOWN)로 읽는다
export const normalizeJudgment = (value) => {
  const v = LEGACY_JUDGMENT[value] ?? value;
  return Object.hasOwn(JUDGMENT_ORDER, v) ? v : "UNKNOWN";
};

// 쓸 수 없는 이유(unavailableReason)별 안내
const NOT_ALLOWED_NOTE = {
  AIR_BANNED: AIR_BANNED_MESSAGE,
  DOMESTIC_ONLY: "이 상품은 국내 도매로만 구할 수 있어요.",
  SOURCING_LIMIT: "소싱 조건상 이 공급 방식은 쓸 수 없어요.",
};

const judgmentOf = (option) => normalizeJudgment(option?.judgment);

// 직접 입력한 걸리는 일수(days)를 타임라인의 도착 마감과 견준다 (서버 판정 기준과 같은 마감: 가능 goDays, 위험 riskDays, 확실 goDaysSure).
//  - days 이내면 가능, 위험 마감 이내면 위험, 그보다 늦으면 늦음. 일수를 안 썼거나(0) 마감 정보가 없으면 null(판정 불가)
function customJudgment(days, deadline) {
  if (!(days > 0) || !deadline) return null;
  const { goDays, riskDays, goDaysSure } = deadline;
  if (goDays == null && riskDays == null) return null;
  if (goDays != null && days <= goDays) {
    return { judgment: "AVAILABLE", confidence: goDaysSure != null && days <= goDaysSure ? "SURE" : "UNSURE" };
  }
  if (riskDays != null && days <= riskDays) return { judgment: "RISKY", confidence: null };
  return { judgment: "LATE", confidence: null };
}

// 내 발주 설정으로 상품 하나를 읽는다. 서버가 준 공급 방식 3개(supplyOptions) 중 내가 고른 것을 찾는다.
//  - 준비 기간(prepDays)은 서버가 요청 때 이미 반영했다 (바뀌면 다시 불러온다)
//  - 설정이 항공인데 항공 불가 상품이면 이 화면에서만 해운 기준으로 읽는다 (저장된 설정은 그대로)
//  - 직접 입력(CUSTOM)은 서버가 공급 방식별 판정을 주지 않는다. 상세 페이지처럼 타임라인의 도착 마감(deadline)을 넘겨 주면
//    "내가 쓴 일수"와 마감 일수를 비교해서 판정하고, 못 넘겨 주면(보드 등) 판정 불가(UNKNOWN)로 둔다
export function evaluateItem(item, settings, deadline = null) {
  const options = item.supplyOptions ?? [];
  const find = (type) => options.find((o) => o.supplyType === type);
  const used = item.peakDaysLeft?.used ?? null;

  if (settings.supplyType === "CUSTOM") {
    const derived = customJudgment(settings.customDays, deadline);
    return {
      supplyType: "CUSTOM",
      leadDays: settings.customDays,
      used,
      judgment: derived?.judgment ?? "UNKNOWN",
      confidence: derived?.confidence ?? null,
      unavailableReason: null,
      switchedToSea: false,
      customUnsupported: derived == null,
    };
  }

  const wanted = find(settings.supplyType);
  const airBanned = wanted?.supplyType === "AIR" && wanted.unavailableReason === "AIR_BANNED";
  const switchedToSea = airBanned && find("SEA") != null;
  const option = switchedToSea ? find("SEA") : wanted;
  const supplyType = option?.supplyType ?? settings.supplyType;

  return {
    supplyType,
    leadDays: option?.leadDays ?? FIXED_LEAD_DAYS[supplyType] ?? 0,
    used,
    judgment: judgmentOf(option),
    confidence: option?.confidence ?? null,
    unavailableReason: option?.unavailableReason ?? null,
    switchedToSea,
    customUnsupported: false,
  };
}

// 판정 → 화면 문구. label: 박스 글자, note: 한 줄 안내
export function verdictOf({ judgment, confidence, unavailableReason, customUnsupported }) {
  switch (judgment) {
    case "AVAILABLE":
      return confidence === "UNSURE"
        ? { label: "가능 — 늦어질 수 있음", note: "지금 발주하면 수요가 남아 있을 때 도착하지만, 늦어질 수 있어요" }
        : { label: confidence === "SURE" ? "가능(확실)" : "가능", note: "지금 발주하면 수요가 남아 있을 때 도착해요" };
    case "RISKY":
      return { label: "위험", note: "도착할 때쯤 수요가 줄어들 수 있어요" };
    case "LATE":
      return confidence === "UNSURE"
        ? { label: "늦음 — 아직 가능성 있음", note: "수요가 많이 빠졌을 가능성이 높지만, 아직 가능성은 남아 있어요" }
        : { label: confidence === "SURE" ? "늦음(확실)" : "늦음", note: "도착할 때 수요가 이미 빠졌을 가능성이 높아요" };
    case "EARLY":
      return { label: "시즌 전", note: "지금 발주하면 시즌이 오기 전에 도착합니다. 시즌이 가까워지면 다시 확인하세요." };
    case "NOT_ALLOWED":
      return { label: "사용 불가", note: NOT_ALLOWED_NOTE[unavailableReason] ?? "이 공급 방식은 쓸 수 없어요" };
    default:
      return {
        label: "판정 불가",
        note: customUnsupported
          ? "직접 입력한 일수로는 판정할 수 없어요. 걸리는 일수를 입력하거나 공급 방식을 골라 주세요"
          : "예측 데이터가 부족해서 판정할 수 없어요",
      };
  }
}

// 필터: "기타"는 시즌 전 + 판정 불가 + 사용 불가
export const matchesJudgmentFilter = (judgment, filter) =>
  filter === "ALL" || (filter === "OTHER" ? judgment === "EARLY" || judgment === "UNKNOWN" || judgment === "NOT_ALLOWED" : judgment === filter);

// 정렬: judgment(가능→시즌 전→위험→판정불가→늦음→사용 불가) / peak(남은 일수 적은 순, 지났거나 null은 맨 뒤)
export function sortRows(rows, sortKey) {
  const copy = [...rows];
  if (sortKey === "peak") {
    const key = (r) => (r.ev.used === null || r.ev.used < 0 ? Infinity : r.ev.used);
    return copy.sort((a, b) => key(a) - key(b));
  }
  return copy.sort((a, b) => JUDGMENT_ORDER[normalizeJudgment(a.ev.judgment)] - JUDGMENT_ORDER[normalizeJudgment(b.ev.judgment)]);
}
