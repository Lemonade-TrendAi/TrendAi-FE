import useReveal from "@/hooks/useReveal";
import domestic from "@/assets/delivery/domestic.png";
import air from "@/assets/delivery/air.png";
import sea from "@/assets/delivery/sea.png";

// 공급 방식 카드 3장 (왼쪽부터 국내 → 항공 → 해운).
// 스크롤하면 왼쪽 카드부터 하나씩 올라오고, 마우스를 올리면 살짝 떠오르며 커진다. 뒤집히지 않고 반응만 한다.
const CARDS = [
  { src: domestic, title: "국내" },
  { src: air, title: "항공" },
  { src: sea, title: "해운" },
];

const STEP = 200; // 카드 사이 간격(ms)

function Card({ src, title, delay }) {
  const [ref, shown] = useReveal(0.25);

  return (
    // 바깥: 스크롤 등장(올라오기) / 안쪽: 마우스를 올리면 앞으로 떠오르는 반응
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-12 opacity-0"}`}
    >
      <div className="group flex h-[320px] w-full cursor-default flex-col items-center rounded-3xl bg-surface px-6 pt-8 pb-7 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition duration-300 ease-out hover:-translate-y-2 hover:scale-[1.04] hover:shadow-[0_20px_40px_rgba(0,0,0,0.14)]">
        <div className="flex h-[200px] w-full items-center justify-center">
          <img src={src} alt="" className="max-h-full max-w-full object-contain" />
        </div>
        <p className="mt-5 text-2xl font-bold text-ink-1">{title}</p>
      </div>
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
        리드타임은 상품을 주문한 뒤 받기까지 걸리는 기간이에요. 공급 방식마다 달라서, 방식별 판정을 따로 보여드려요.
      </p>
    </div>
  );
}
