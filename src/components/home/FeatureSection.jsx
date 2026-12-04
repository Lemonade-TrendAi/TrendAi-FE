import { Link } from "react-router-dom";

// 애플식 스토리텔링 섹션: 헤드라인 + 보조설명 + 화면 미리보기 하나를 찍어내는 공통 섹션.
// tone="soft"면 교차 배경(#f5f5f7에 해당하는 bg-bg)을, 기본은 흰 배경(bg-surface)을 쓴다.
// tone="dark"면 검은 배경 + 흰 글씨, 미리보기 테두리/배경 없이 내용이 배경 위에 바로 놓인다.
// AppLayout 본문에 이미 px-8 패딩이 있어서 -mx-8으로 상쇄해 배경을 풀블리드로 만든다.
// to를 주면 전체가 그 경로로 가는 카드가 되고, 미리보기 아래 "더 알아보기" 버튼이 붙는다.
// bare를 주면 미리보기 바깥의 테두리/배경 상자 없이 visual만 그대로 놓는다.
// visual(React 노드)을 주면 image/placeholder 대신 그 내용을 미리보기 자리에 넣는다.
const TONE = {
  white: { section: "bg-surface", title: "text-ink-1", desc: "text-ink-5", preview: "border border-border bg-surface-soft" },
  soft: { section: "bg-bg", title: "text-ink-1", desc: "text-ink-5", preview: "border border-border bg-surface-soft" },
  dark: { section: "bg-black", title: "text-white", desc: "text-white/70", preview: "" },
};

export default function FeatureSection({ headline, description, image, visual, bare = false, tone = "white", to }) {
  const t = TONE[tone] ?? TONE.white;

  const preview = (
    <div className={bare ? "mt-10" : `mt-10 overflow-hidden rounded-2xl ${t.preview}`}>
      {visual ? (
        visual
      ) : image ? (
        <img src={image} alt="" className="w-full" />
      ) : (
        <div className="flex h-[360px] items-center justify-center text-sm text-ink-6">미리보기 이미지 준비 중</div>
      )}
    </div>
  );

  return (
    <section className={`-mx-8 overflow-x-clip px-8 py-20 ${t.section}`}>
      <div className="mx-auto max-w-[960px] text-center">
        <h2 className={`text-[32px] leading-[1.3] font-bold ${t.title}`}>{headline}</h2>
        <p className={`mt-3 text-base leading-[1.5] ${t.desc}`}>{description}</p>
        {to ? (
          <Link to={to} className="group block cursor-pointer">
            {preview}
            <span className="mt-8 inline-block rounded-full bg-white px-9 py-3.5 text-lg font-bold text-black transition group-hover:bg-white/85">
              더 알아보기
            </span>
          </Link>
        ) : (
          preview
        )}
      </div>
    </section>
  );
}
