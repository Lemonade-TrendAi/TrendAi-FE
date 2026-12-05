import { Link } from "react-router-dom";
import Card from "@/components/common/Card";

// 영상에서 뽑은 공급 제약 표시. 확정이 아니라 "확인 필요"로만 보여 준다.
const FLAG_LABEL = {
  battery: "배터리",
  liquid: "액체",
  fresh: "신선·냉장",
  brandOnly: "특정 브랜드 위주",
};
const STATUS_LABEL = { RISING_NEW: "새로 오르는 중", RISING_SEASONAL: "시즌 상승", WARMING: "오를 조짐" };
const RELATION_LABEL = { INGREDIENT: "재료", PART: "부품", TOOL: "도구", COMPANION: "같이 쓰는 상품" };

// 오늘 뜨는 상품 카드 한 장. 피드 상품은 keywordId가 없어서(V3 이후 추가 예정) 있을 때만 상세 분석 링크를 보여 준다.
export default function FeedCard({ item }) {
  const flags = Object.entries(item.flags ?? {}).filter(([, on]) => on);
  const videos = (item.videos ?? []).slice(0, 3);
  const related = item.related ?? [];

  return (
    <Card className="p-[23px]">
      <div className="flex items-start gap-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-white">
          {item.rank}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl leading-[1.4] font-bold text-ink-1">{item.name}</h2>
            {item.kind && <span className="rounded-md bg-tag px-2 py-0.5 text-xs text-ink-4">{item.kind}</span>}
            {item.textSource === "AI" && <span className="rounded-md bg-tag px-2 py-0.5 text-[11px] font-bold text-ink-4">AI 작성</span>}
          </div>
          <p className="mt-1 text-xs text-ink-5">
            최근 7일 {item.channels7d ?? 0}개 채널에서 확산
            {item.surgeChannels7d > 0 && ` · 급등 ${item.surgeChannels7d}개`}
            {item.riseX != null && ` · 쇼핑 클릭 ${item.riseX}배`}
          </p>
        </div>
        {item.keywordId != null && (
          <Link to={`/detail/${item.keywordId}`} className="shrink-0 text-sm font-bold text-primary hover:underline">
            분석 보기 →
          </Link>
        )}
      </div>

      {item.whyText && <p className="mt-4 text-sm leading-[1.6] text-ink-2">{item.whyText}</p>}
      {item.checkText && (
        <p className="mt-1.5 text-sm leading-[1.6] text-ink-4">
          <span className="font-bold text-ink-3">확인할 점 · </span>
          {item.checkText}
        </p>
      )}

      {flags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {flags.map(([key]) => (
            <span key={key} className="rounded-md border border-warn bg-warn-soft px-2 py-0.5 text-xs font-bold text-warn">
              {FLAG_LABEL[key] ?? key} · 확인 필요
            </span>
          ))}
        </div>
      )}

      {videos.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {videos.map((v) => (
            <a
              key={v.videoId}
              href={`https://www.youtube.com/watch?v=${v.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-[160px]"
            >
              <img
                src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`}
                alt=""
                loading="lazy"
                className="aspect-video w-full rounded-lg bg-track object-cover"
              />
              <span className="mt-1 block truncate text-xs text-ink-4">{v.title ?? "영상 보기"}</span>
            </a>
          ))}
        </div>
      )}

      {related.length > 0 && (
        <div className="mt-4 border-t border-divider pt-3">
          <p className="text-xs font-bold text-ink-3">같이 오르는 연관 상품</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {related.map((r) => (
              <li key={r.key} className="text-[13px] leading-[1.5] text-ink-2">
                <span className="font-bold">{r.name}</span>
                <span className="text-ink-5">
                  {[STATUS_LABEL[r.naverStatus], RELATION_LABEL[r.relation], r.riseX != null && `${r.riseX}배`]
                    .filter(Boolean)
                    .map((x) => ` · ${x}`)
                    .join("")}
                </span>
                {r.note && <span className="block text-xs text-ink-5">{r.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
