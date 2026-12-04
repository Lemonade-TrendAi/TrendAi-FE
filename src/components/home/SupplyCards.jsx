import { useState } from "react";
import useReveal from "@/hooks/useReveal";
import domestic from "@/assets/delivery/domestic.png";
import air from "@/assets/delivery/air.png";
import sea from "@/assets/delivery/sea.png";

// 공급 방식 카드 3장 (왼쪽부터 국내 → 항공 → 해운). 리드타임은 프로젝트 고정값(4/10/21일).
// 스크롤하면 왼쪽 카드부터 하나씩 올라오고, 클릭하면 뒤집혀서 리드타임(뒷면)이 보인다. 다시 클릭하면 앞면.
const CARDS = [
  { src: domestic, title: "국내", days: 4 },
  { src: air, title: "항공", days: 10 },
  { src: sea, title: "해운", days: 21 },
];

const STEP = 200; // 카드 사이 간격(ms)

// 그림자는 버튼이 아니라 각 면(앞/뒤)에 둔다. 버튼에 두면 뒤집는 동안 제자리에 남아 카드 뒤 배경처럼 보인다.
const FACE =
  "absolute inset-0 flex flex-col items-center rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-shadow duration-300 group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.14)]";
const HIDE_BACK = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

function Card({ src, title, days, delay }) {
  const [ref, shown] = useReveal(0.25);
  const [flipped, setFlipped] = useState(false);

  return (
    // 바깥: 스크롤 등장(올라오기) / 중간: 마우스 올리면 앞으로 / 안쪽: 클릭 시 뒤집기
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-12 opacity-0"}`}
    >
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        aria-label={`${title} 카드 뒤집기`}
        className="group block h-[320px] w-full cursor-pointer rounded-3xl transition duration-300 ease-out hover:-translate-y-2 hover:scale-[1.04]"
        style={{ perspective: "1000px" }}
      >
        <div
          className="relative h-full w-full transition-transform duration-700 ease-in-out"
          style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
        >
          {/* 앞면: 이미지 + 제목 */}
          <div className={`${FACE} bg-surface px-6 pt-8 pb-7`} style={HIDE_BACK}>
            <div className="flex h-[200px] w-full items-center justify-center">
              <img src={src} alt="" className="max-h-full max-w-full object-contain" />
            </div>
            <p className="mt-5 text-2xl font-bold text-ink-1">{title}</p>
          </div>

          {/* 뒷면: 리드타임 */}
          <div
            className={`${FACE} justify-center bg-primary-soft`}
            style={{ ...HIDE_BACK, transform: "rotateY(180deg)" }}
          >
            <p className="text-lg text-ink-3">{title} 리드타임</p>
            <p className="mt-2 text-[64px] leading-none font-bold text-primary">{days}일</p>
          </div>
        </div>
      </button>
    </div>
  );
}

export default function SupplyCards() {
  return (
    <div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {CARDS.map((card, i) => (
          <Card key={card.title} {...card} delay={i * STEP} />
        ))}
      </div>
      <p className="mt-8 text-sm leading-relaxed text-ink-5">
        리드타임은 상품을 주문한 뒤 받기까지 걸리는 기간이에요. 카드를 눌러 방식별 기간을 확인해 보세요.
      </p>
    </div>
  );
}
