// 검색어 ↔ 상품 이름/별칭 매칭 (AI 해석 없이 단순 비교)

// 공백 제거 + 소문자
export const normalize = (text) => text.replace(/\s+/g, "").toLowerCase();

// 검색어와 가장 잘 맞는 상품 하나를 고른다. 없으면 null.
//  - 이름/별칭과 정확히 일치하면 가장 우선
//  - 그다음은 서로 포함되는 경우 중 일치 문자열이 가장 긴 것 (같으면 목록에서 먼저 나온 것)
//      · 검색어가 이름/별칭을 포함:   "전기요 사고 싶어" → 전기요
//      · 이름/별칭이 검색어를 포함:   "크리스마스"       → 미니 크리스마스 트리
//  - 검색어가 1글자면 "이름이 검색어를 포함"은 보지 않는다 ("전" 한 글자로 전기요가 열리는 것을 막는다)
export function matchKeyword(query, products) {
  const q = normalize(query);
  if (!q) return null;

  let best = null;
  let bestScore = 0;
  for (const product of products) {
    for (const name of [product.name, ...(product.aliases ?? [])]) {
      if (!name) continue;
      const n = normalize(name);
      let score = 0;
      if (n === q) score = 1000 + n.length;
      else if (q.includes(n)) score = n.length;
      else if (q.length >= 2 && n.includes(q)) score = q.length;
      if (score > bestScore) {
        best = product;
        bestScore = score;
      }
    }
  }
  return best;
}
