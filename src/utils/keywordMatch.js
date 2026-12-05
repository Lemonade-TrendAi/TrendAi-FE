// 검색어 ↔ 상품 이름/별칭 매칭 (AI 해석 없이 단순 비교)

// 편집 거리(삽입/삭제/치환 최소 횟수)
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n];
}

// 문장(q) 안에서 상품명(name)과 가장 비슷한 부분을 찾아 그때의 편집 거리를 돌려준다.
// name 길이 기준으로 윈도우를 슬라이딩하며 비교 (문장 뒤에 "~사고 싶어" 같은 군더더기가 붙어 있어도 괜찮게)
function closestDistance(q, name) {
  let min = Infinity;
  for (let i = 0; i < q.length; i++) {
    for (let len = Math.max(1, name.length - 1); len <= name.length + 1; len++) {
      const window = q.slice(i, i + len);
      if (!window) continue;
      const d = levenshtein(window, name);
      if (d < min) min = d;
    }
  }
  return min;
}

// 공백 제거 + 소문자
export const normalize = (text) => text.replace(/\s+/g, "").toLowerCase();

// 검색어에 맞는 상품 후보 목록. 확실하면 1개, 비슷하게 맞는 상품이 여럿(예: "보온" → 보온 텀블러/도시락/물주머니)이면
// 그 상품들을 모두 돌려줘서 화면에서 고르게 한다. 없으면 [].
export function matchCandidates(query, products) {
  const q = normalize(query);
  if (!q) return [];

  // 상품마다 가장 높은 일치 점수를 구한다
  const scored = [];
  for (const product of products) {
    let score = 0;
    for (const name of [product.name, ...(product.aliases ?? [])]) {
      if (!name) continue;
      const n = normalize(name);
      if (n === q) score = Math.max(score, 1000 + n.length);
      else if (q.includes(n)) score = Math.max(score, n.length);
      else if (q.length >= 2 && n.includes(q)) score = Math.max(score, q.length);
    }
    if (score > 0) scored.push({ product, score });
  }
  if (scored.length > 0) {
    const top = Math.max(...scored.map((s) => s.score));
    return scored.filter((s) => s.score === top).map((s) => s.product);
  }

  // 단어 순서가 다른 경우: 검색어의 단어(2글자 이상)가 전부 상품 이름/별칭 안에 들어 있으면 맞는 것으로 본다 ("후드 패딩" → 후드 경량패딩)
  const tokens = query.split(/\s+/).map(normalize).filter((t) => t.length >= 2);
  if (tokens.length >= 2) {
    const hits = products.filter((p) =>
      [p.name, ...(p.aliases ?? [])].some((name) => name && tokens.every((t) => normalize(name).includes(t))),
    );
    if (hits.length > 0) return hits;
  }

  const fuzzy = matchKeyword(query, products);
  return fuzzy ? [fuzzy] : [];
}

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

  if (!best) {
    let bestDist = Infinity;
    for (const product of products) {
      for (const name of [product.name, ...(product.aliases ?? [])]) {
        if (!name) continue;
        const n = normalize(name);
        if (n.length < 2) continue; // 한 글자 이름은 오타 매칭 위험이 커서 제외 (기존 1글자 검색어 제외 규칙과 같은 맥락)
        const threshold = Math.max(1, Math.floor(n.length * 0.3)); // 이름 길이의 약 30%까지만 오타로 인정
        const dist = closestDistance(q, n);
        if (dist <= threshold && dist < bestDist) {
          best = product;
          bestDist = dist;
        }
      }
    }
  }

  return best;
}
