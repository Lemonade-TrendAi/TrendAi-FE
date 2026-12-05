// 상품 이미지: src/assets/products/{keywordId}.webp (투명 배경). 파일이 없는 상품은 카테고리 아이콘으로 대신한다.
export const PRODUCT_IMAGES = Object.fromEntries(
  Object.entries(import.meta.glob("@/assets/products/*.webp", { eager: true, import: "default" })).map(([path, url]) => [
    path.match(/(\d+)\.webp$/)[1],
    url,
  ]),
);
