import { useState } from "react";
import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton from "@/components/common/Skeleton";
import { formatViews } from "@/utils/format";

// 유튜브 썸네일 주소. 백엔드가 thumbnailUrl을 주면 그걸 쓰고, 없으면 videoId로 만든다.
const thumbnailOf = (video) => video.thumbnailUrl ?? `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;

function VideoCard({ video }) {
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <article className="group overflow-hidden rounded-2xl bg-surface ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
      <a
        href={`https://www.youtube.com/watch?v=${video.videoId}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${video.title} 영상 보기`}
        className="relative block aspect-video overflow-hidden bg-track"
      >
        {thumbFailed ? (
          // 썸네일을 못 불러왔을 때 (예: mock의 가짜 videoId)
          <span className="flex size-full items-center justify-center text-2xl text-primary">▶</span>
        ) : (
          <img
            src={thumbnailOf(video)}
            alt=""
            loading="lazy"
            onError={() => setThumbFailed(true)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {/* 마우스를 올리면 재생 버튼이 뜬다 */}
        <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/25">
          <span className="flex size-12 scale-75 items-center justify-center rounded-full bg-white/95 pl-0.5 text-lg text-ink-1 opacity-0 shadow-lg transition-all duration-300 group-hover:scale-100 group-hover:opacity-100" aria-hidden="true">
            ▶
          </span>
        </span>
        <span className="absolute top-3 left-3 flex h-7 min-w-7 items-center justify-center rounded-full bg-ink-1 px-2.5 text-[13px] leading-none font-bold text-white shadow-md">
          {video.rank}위
        </span>
      </a>

      <div className="p-5">
        <h3 className="line-clamp-2 min-h-[2.8em] text-base leading-[1.4] font-bold text-ink-1">{video.title}</h3>
        {video.channelName && (
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(video.channelName)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm leading-[1.5] font-medium text-primary hover:underline"
          >
            {video.channelName}
          </a>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-divider pt-3">
          <span className="text-sm leading-[1.5] text-ink-4">
            조회수 <b className="font-bold text-ink-1 tabular-nums">{formatViews(video.viewCount)}</b>
          </span>
          {video.uploadDaysAgo != null && (
            <span className="rounded-full bg-surface-soft px-2.5 py-0.5 text-xs leading-[1.5] text-ink-4 ring-1 ring-border/60">업로드 {video.uploadDaysAgo}일차</span>
          )}
          {video.growthLabel === "FAST" && (
            <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs leading-[1.5] font-bold text-warn">🔥 빠른 성장</span>
          )}
        </div>
      </div>
    </article>
  );
}

// 리뷰 영상 TOP 3: 유튜브 썸네일 + 제목/채널/조회수
// loading: 썸네일, 제목, 채널, 조회수 줄만 회색 블록으로 비운다. (Figma는 24px 막대지만, 지금 카드가 16:9 썸네일 구조라 그 크기에 맞췄다)
export default function ReviewVideos({ videos, loading = false }) {
  if (loading) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6" aria-busy="true">
        <SectionTitle titleClassName="text-2xl leading-8" title="▶ 조회 속도가 빠른 신규 리뷰 영상 TOP 3" />
        <div className="mt-5 grid grid-cols-1 items-start gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <article key={i} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
              <Skeleton className="aspect-video w-full" />
              <div className="p-5">
                <Skeleton className="h-4 w-[88%] rounded" />
                <Skeleton className="mt-2 h-4 w-[60%] rounded" />
                <Skeleton className="mt-3.5 h-3.5 w-[40%] rounded" tone="dark" />
                <div className="mt-3 border-t border-divider pt-3">
                  <Skeleton className="h-4 w-[55%] rounded" tone="dark" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <SectionTitle titleClassName="text-2xl leading-8" title="▶ 조회 속도가 빠른 신규 리뷰 영상 TOP 3" />
      {videos?.length ? (
        <div className="mt-5 grid grid-cols-1 items-start gap-4 md:grid-cols-3">
          {videos.map((video) => (
            <VideoCard key={video.videoId} video={video} />
          ))}
        </div>
      ) : (
        // 영상 목록이 [] 인 것은 에러가 아니라 정상 응답이다
        <p className="mt-4 text-sm text-ink-5">아직 소개할 신규 리뷰 영상이 없어요.</p>
      )}
    </Card>
  );
}
