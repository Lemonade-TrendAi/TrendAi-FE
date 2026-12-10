import { useEffect, useRef, useState } from "react";
import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton from "@/components/common/Skeleton";

// 발주 판단 근거 요약: 01, 02, 03 번호 목록 (백엔드 문장 앞의 "1. " 번호는 떼어낸다)
// loading: 번호 원과 근거 문장 3줄(Figma: 너비 91%, 77%, 82%)만 회색 블록으로 비운다.
const SKELETON_LINE_WIDTHS = ["w-[91%]", "w-[77%]", "w-[82%]"];

export default function JudgmentReasons({ reasons, loading = false }) {
  if (loading) {
    return (
      <Card className="px-[23px] pt-[23px] pb-7" aria-busy="true">
        <SectionTitle titleClassName="text-2xl leading-8" title="발주 판단 근거 요약" />
        <div className="mt-5 flex flex-col gap-3">
          {SKELETON_LINE_WIDTHS.map((width) => (
            <div key={width} className="flex items-start gap-4 rounded-2xl bg-surface-soft px-5 py-4">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex-1">
                <Skeleton className={`mt-[9px] h-3.5 rounded ${width}`} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    );
  }

  return <TypedReasons reasons={reasons} />;
}

const TYPE_MS = 28; // 글자 하나 치는 간격

// 화면에 보이기 시작하면 근거를 한 줄씩, 타자 치듯 한 글자씩 보여 준다.
//  글자 수를 센 하나의 카운터(typed)로 모든 줄을 이어서 친다. 아직 안 친 글자는 투명하게 자리만 잡아 둬서 카드 높이가 변하지 않는다.
function TypedReasons({ reasons }) {
  const texts = reasons.map((r) => r.replace(/^\d+\.\s*/, ""));
  const total = texts.reduce((n, t) => n + t.length, 0);
  const key = texts.join("\n");
  const ref = useRef(null);
  const [started, setStarted] = useState(false);
  const [typed, setTyped] = useState(0);

  // 카드가 화면에 20% 이상 보이면 시작 (모션 줄이기 설정이면 바로 전부 보여 줌)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setStarted(true);
      setTyped(Infinity);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 시작되면 글자를 하나씩 늘린다. 근거 내용이 바뀌면(재현 날짜 변경 등) 처음부터 다시 친다.
  useEffect(() => {
    if (!started || typed === Infinity) return;
    setTyped(0);
    const id = setInterval(() => {
      setTyped((n) => {
        if (n >= total) {
          clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, TYPE_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, key]);

  let offset = 0;
  return (
    <Card className="px-[23px] pt-[23px] pb-7">
      <SectionTitle titleClassName="text-2xl leading-8" title="발주 판단 근거 요약" />
      <ol ref={ref} className="mt-5 flex flex-col gap-3">
        {texts.map((text, i) => {
          const start = offset;
          offset += text.length;
          const n = Math.min(Math.max(typed - start, 0), text.length); // 이 줄에서 친 글자 수
          const typing = started && n > 0 && n < text.length;
          return (
            <li
              key={i}
              className={`flex items-start gap-4 rounded-2xl bg-surface-soft px-5 py-4 ring-1 ring-border/60 transition-opacity duration-500 ${n > 0 ? "opacity-100" : "opacity-30"}`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-1 text-[13px] leading-none font-bold text-white tabular-nums">
                {i + 1}
              </span>
              <p className="pt-[5px] text-[15px] leading-[1.65] font-medium text-ink-2">
                {text.slice(0, n)}
                {typing && <span className="ml-px inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-ink-2" aria-hidden="true" />}
                <span className="invisible">{text.slice(n)}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
