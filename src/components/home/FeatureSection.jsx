import { Link } from "react-router-dom";

// 애플식 스토리텔링 섹션: 헤드라인 + 보조설명 + 화면 미리보기 하나를 찍어내는 공통 섹션.
// tone="soft"면 교차 배경(#f5f5f7에 해당하는 bg-bg)을, 기본은 흰 배경(bg-surface)을 쓴다.
// AppLayout 본문에 이미 px-8 패딩이 있어서 -mx-8으로 상쇄해 배경을 풀블리드로 만든다.
// to를 주면 전체가 그 경로로 가는 카드가 되고, 미리보기 아래 "자세히 보기" 링크 문구가 붙는다.
export default function FeatureSection({ headline, description, image, tone = "white", to }) {
  const preview = (
    <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-surface-soft">
      {image ? (
        <img src={image} alt="" className="w-full" />
      ) : (
        <div className="flex h-[360px] items-center justify-center text-sm text-ink-6">미리보기 이미지 준비 중</div>
      )}
    </div>
  );

  return (
    <section className={`-mx-8 px-8 py-20 ${tone === "soft" ? "bg-bg" : "bg-surface"}`}>
      <div className="mx-auto max-w-[960px] text-center">
        <h2 className="text-[32px] leading-[1.3] font-bold text-ink-1">{headline}</h2>
        <p className="mt-3 text-base leading-[1.5] text-ink-5">{description}</p>
        {to ? (
          <Link to={to} className="group block cursor-pointer">
            {preview}
            <span className="mt-4 inline-block text-sm font-bold text-primary group-hover:underline">
              자세히 보기 →
            </span>
          </Link>
        ) : (
          preview
        )}
      </div>
    </section>
  );
}
