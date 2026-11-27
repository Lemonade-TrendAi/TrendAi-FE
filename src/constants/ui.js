// 판정 3종: 백엔드 값 → 화면 라벨/색상
export const JUDGMENT = {
  ORDER_NOW: { label: "발주가능", className: "bg-order-now text-white" },
  WATCH: { label: "관찰", className: "bg-watch text-white" },
  TOO_LATE: { label: "늦음", className: "bg-too-late text-white" },
};

// 칩 4종: AI가 문장에서 뽑은 요소의 타입
export const CHIP = {
  PRODUCT: { label: "상품", className: "bg-chip-product text-chip-product-text" },
  ATTRIBUTE: { label: "속성", className: "bg-chip-attribute text-chip-attribute-text" },
  SUPPLY: { label: "공급처", className: "bg-chip-supply text-chip-supply-text" },
  DEFAULT: { label: "기본값", className: "bg-chip-default text-chip-default-text" },
};
