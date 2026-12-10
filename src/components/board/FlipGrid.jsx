import { useEffect, useLayoutEffect, useRef } from "react";

// 카드 목록 틀: 판정이 바뀌어 카드 순서가 달라지면, 카드가 옛 자리에서 새 자리로 미끄러지듯 움직인다 (경로 선은 그리지 않는다).
//  - 방식(FLIP): 그릴 때마다 카드 위치를 재서 바로 전 위치와 비교 → 움직인 카드만 옛 자리로 되돌려 놓고 새 자리로 애니메이션
//  - items: [{ id, node }]  (id는 상품 번호. 새로 생긴 카드는 움직임 없이 그냥 나타난다)
const DURATION = 800;
const MIN_MOVE = 6; // 이만큼(px)보다 덜 움직이면 무시

export default function FlipGrid({ items, className = "" }) {
  const gridRef = useRef(null);
  const prev = useRef(new Map()); // id → { x, y, w, h } (그리드 기준 좌표)

  // 카드 위치는 offsetLeft/Top(변형 transform을 무시한 원래 자리)으로 잰다.
  //  getBoundingClientRect는 움직이는 중인 카드의 "지금 화면 위치"를 줘서, 애니메이션을 건 직후 다시 재면 또 움직인 걸로 읽고
  //  무한히 다시 그리다가 앱이 오류 화면으로 떨어졌다.
  const measure = () => {
    const grid = gridRef.current;
    const map = new Map();
    if (!grid) return map;
    grid.querySelectorAll(":scope > [data-flip-id]").forEach((el) => {
      map.set(el.dataset.flipId, { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    });
    return map;
  };

  // 그릴 때마다: 새 위치를 재서 옛 위치와 다르면 움직임을 건다
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const next = measure();
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    grid.querySelectorAll(":scope > [data-flip-id]").forEach((el) => {
      const a = prev.current.get(el.dataset.flipId);
      const b = next.get(el.dataset.flipId);
      if (!a || !b) return;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (Math.hypot(dx, dy) < MIN_MOVE || reduce) return;
      el.style.zIndex = "20";
      el
        .animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(1.03)`, filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.28))" },
            { transform: "translate(0, 0) scale(1)", filter: "drop-shadow(0 0 0 rgba(0,0,0,0))" },
          ],
          { duration: DURATION, easing: "cubic-bezier(0.22, 0.61, 0.36, 1)" },
        )
        .finished.then(() => (el.style.zIndex = ""))
        .catch(() => (el.style.zIndex = ""));
    });
    prev.current = next;
  });

  // 창 크기가 바뀌면 카드 위치도 바뀌므로, 움직임으로 오해하지 않게 기준 위치를 다시 잰다
  useEffect(() => {
    const onResize = () => (prev.current = measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div ref={gridRef} className={`relative ${className}`}>
      {items.map(({ id, node }) => (
        <div key={id} data-flip-id={id} className="relative">
          {node}
        </div>
      ))}
    </div>
  );
}
