import useReveal from "@/hooks/useReveal";
import jacket from "@/assets/fan/jacket.png";
import boots from "@/assets/fan/boots.png";
import earmuffs from "@/assets/fan/earmuffs.png";
import socks from "@/assets/fan/socks.png";
import tree from "@/assets/fan/tree.png";
import planner from "@/assets/fan/planner.png";

// 상품들이 촤라락 펼쳐지는 부채꼴 배치. 왼쪽이 맨 앞(크고 위), 오른쪽으로 갈수록 뒤에 겹친다.
// 등장은 오른쪽 → 왼쪽 순서. 위치·크기·기울기는 이 배열 값만 고치면 된다.
//  x: 가로 중심(%), h: 높이(px), rot: 기울기(deg), y: 바닥에서 띄우는 높이(px)
const ITEMS = [
  { src: jacket, x: 15, h: 330, rot: -4, y: 20 },
  { src: boots, x: 31, h: 190, rot: 3, y: 30 },
  { src: earmuffs, x: 46, h: 230, rot: -2, y: 60 },
  { src: socks, x: 60, h: 200, rot: 4, y: 40 },
  { src: tree, x: 74, h: 300, rot: -3, y: 50 },
  { src: planner, x: 87, h: 270, rot: 6, y: 70 },
];

const STEP = 220; // 한 개씩 나오는 간격(ms)

export default function ProductFan() {
  const [ref, shown] = useReveal(0.3);
  const last = ITEMS.length - 1;

  return (
    <div
      ref={ref}
      className="relative h-[420px] w-full overflow-hidden"
      style={{ background: "linear-gradient(to bottom, #e9e4f6, #f9f9f9 85%)" }}
    >
      {ITEMS.map((item, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: `${item.x}%`,
            bottom: item.y,
            height: item.h,
            zIndex: ITEMS.length - i,
            transform: "translateX(-50%)",
          }}
        >
          <img
            src={item.src}
            alt=""
            className="h-full w-auto max-w-none"
            style={{
              opacity: shown ? 1 : 0,
              // 오른쪽 바깥에서 날아와 자기 자리로, 기울기도 같이 풀린다
              transform: shown
                ? `translateX(0) rotate(${item.rot}deg)`
                : `translateX(160px) rotate(${item.rot + 14}deg)`,
              transition: "opacity 0.6s ease-out, transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)",
              transitionDelay: `${(last - i) * STEP}ms`,
              filter: "drop-shadow(0 14px 18px rgba(40, 20, 80, 0.22))",
            }}
          />
        </div>
      ))}
    </div>
  );
}
