import categoryAppliance from "@/assets/icons/category-appliance.svg";
import categoryWinter from "@/assets/icons/category-winter.svg";
import categoryChristmas from "@/assets/icons/category-christmas.svg";
import categoryFallback from "@/assets/icons/category-fallback.svg";

// 카테고리별 플레이스홀더 아이콘 (상품 이미지가 없을 때 카드에 대신 보여줄 아이콘)
export const CATEGORY_ICON = {
  소형가전: categoryAppliance,
  방한용품: categoryWinter,
  크리스마스: categoryChristmas,
};
export const CATEGORY_ICON_FALLBACK = categoryFallback;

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

// 수요 단계 (stage)
export const STAGE_LABEL = {
  LEADING: "선행",
  SPREADING: "확산",
  CONVERTING: "구매전환",
  SATURATED: "포화",
};

// 상세 분석의 "발주 판단" 박스: 판정 → 라벨 / 박스 색 / 안내 문구
export const VERDICT = {
  ORDER_NOW: {
    label: "발주 검토",
    note: "지금 발주 시 정점 전 입고 가능",
    boxClassName: "bg-tint text-primary",
    noteClassName: "text-primary",
  },
  WATCH: {
    label: "관찰",
    note: "신호가 더 쌓일 때까지 지켜보세요",
    boxClassName: "bg-warn-soft text-warn",
    noteClassName: "text-warn",
  },
  TOO_LATE: {
    label: "늦음",
    note: "정점 이후 입고될 가능성이 높아요",
    boxClassName: "bg-danger-soft text-danger",
    noteClassName: "text-danger",
  },
};

// 공급 방식별 막대 색 (CSS 변수는 index.css)
export const SUPPLY_COLOR = {
  DOMESTIC: { bar: "bg-supply-domestic", text: "text-supply-domestic" },
  AIR: { bar: "bg-supply-air", text: "text-supply-air" },
  SEA: { bar: "bg-supply-sea", text: "text-supply-sea" },
};
