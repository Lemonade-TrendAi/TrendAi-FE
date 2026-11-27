// 발주 설정 모달의 공급 방식 (mock keywords.json의 allowedSupplyTypes와 같은 값)
export const SUPPLY_OPTIONS = [
  { type: "DOMESTIC", label: "국내 도매", days: 4 },
  { type: "AIR", label: "항공", days: 10 },
  { type: "SEA", label: "해운", days: 21 },
  { type: "CUSTOM", label: "직접 입력", days: null },
];

export const DEFAULT_ORDER_SETTINGS = {
  supplyType: "DOMESTIC",
  customDays: 0,
  prepDays: 3,
};

// 화면에 보여줄 이름. 예) "국내 도매 (4일)"
export function getSupplyLabel({ supplyType, customDays }) {
  const option = SUPPLY_OPTIONS.find((o) => o.type === supplyType) ?? SUPPLY_OPTIONS[0];
  const days = option.type === "CUSTOM" ? customDays : option.days;
  return `${option.label} (${days}일)`;
}
