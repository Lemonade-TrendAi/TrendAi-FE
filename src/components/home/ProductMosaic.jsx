import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import boots from "@/assets/mosaic/boots.png";
import jacket from "@/assets/mosaic/jacket.png";
import warmer from "@/assets/mosaic/warmer.png";
import balaclava from "@/assets/mosaic/balaclava.png";
import lintRemover from "@/assets/mosaic/lint-remover.png";

// 화면에 보이면 한 번만 true가 된다 (스크롤 등장 애니메이션용)
function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 애니메이션 줄이기 설정이거나 IntersectionObserver가 없으면 바로 보여준다
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, shown];
}

// 타일 공통: 아래에서 위로 떠오르며 나타난다. delay로 한 칸씩 차례로 올라오게 한다.
function Tile({ delay = 0, className = "", children }) {
  const [ref, shown] = useReveal();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        shown ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

// 이미지 타일
function ImageTile({ src, delay, className = "" }) {
  return (
    <Tile delay={delay} className={`overflow-hidden rounded-2xl bg-bg ${className}`}>
      <img src={src} alt="" className="h-full w-full object-cover" />
    </Tile>
  );
}

// 애플식 모자이크 배너: 위 3칸 + 아래 (이미지 / 글 / 이미지)
export default function ProductMosaic() {
  return (
    <section className="mx-auto my-16 grid max-w-[1100px] grid-cols-2 gap-3 md:grid-cols-6">
      <ImageTile src={boots} delay={0} className="aspect-square md:col-span-2" />
      <ImageTile src={jacket} delay={120} className="aspect-square md:col-span-2" />
      <ImageTile src={warmer} delay={240} className="col-span-2 aspect-square md:col-span-2" />

      <ImageTile src={balaclava} delay={0} className="aspect-square md:col-span-1 md:aspect-auto" />

      <Tile
        delay={120}
        className="col-span-2 flex flex-col items-center justify-center rounded-2xl bg-[#5c2a12] px-6 py-12 text-center md:col-span-4"
      >
        <h2 className="text-[32px] leading-[1.3] font-bold text-[#fdf3d8]">이번 겨울, 뭐가 뜰까?</h2>
        <p className="mt-2 text-base text-[#fdf3d8]/80">급상승 중인 겨울 상품을 한눈에 확인하세요.</p>
        <Link
          to="/trending"
          className="mt-6 rounded-full bg-[#e8b030] px-6 py-2.5 text-sm font-bold text-[#4a2008] transition hover:bg-[#f0bd45]"
        >
          트렌드 보러가기
        </Link>
      </Tile>

      <ImageTile src={lintRemover} delay={240} className="aspect-square md:col-span-1 md:aspect-auto" />
    </section>
  );
}
