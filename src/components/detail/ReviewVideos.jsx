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
    <article className="overflow-hidden rounded-[10px] bg-surface-soft">
      <a
        href={`https://www.youtube.com/watch?v=${video.videoId}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${video.title} 영상 보기`}
        className="relative block aspect-video bg-track"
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
            className="size-full object-cover"
          />
        )}
        <span className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-xl bg-primary text-[11px] leading-[1.5] font-bold text-white">
          {video.rank}
        </span>
      </a>

      <div className="p-5">
        <h3 className="truncate text-[15px] leading-[1.4] font-bold text-ink-1">{video.title}</h3>
        {video.channelName && (
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(video.channelName)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-[13px] leading-[1.5] text-primary hover:underline"
          >
            {video.channelName}
          </a>
        )}
        <p className="mt-1.5 text-xs leading-[1.5] text-ink-5">
          {video.uploadDaysAgo != null && `업로드 ${video.uploadDaysAgo}일차 · `}조회수 {formatViews(video.viewCount)}
        </p>
        {video.growthLabel === "FAST" && (
          <span className="mt-2.5 inline-block rounded-xl bg-warn-soft px-2.5 py-[3px] text-[11px] leading-[1.5] text-warn">
            🔥 빠른 성장
          </span>
        )}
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
        <SectionTitle title="▶ 조회 속도가 빠른 신규 리뷰 영상 TOP 3" />
        <div className="mt-[15px] grid grid-cols-1 items-start gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <article key={i} className="overflow-hidden rounded-[10px] bg-surface-soft">
              <Skeleton className="aspect-video w-full" />
              <div className="p-5">
                <div className="flex h-[21px] items-center">
                  <Skeleton className="h-3.5 w-[81%] rounded" />
                </div>
                <div className="mt-3 flex h-[19.5px] items-center">
                  <Skeleton className="h-3 w-[54%] rounded" tone="dark" />
                </div>
                <div className="mt-1.5 flex h-[18px] items-center">
                  <Skeleton className="h-3 w-[63%] rounded" tone="dark" />
                </div>
                {/* 가장 빠르게 큰 영상(첫 카드)에는 "빠른 성장" 뱃지가 붙는 경우가 많아 그 자리도 미리 비워 둔다 */}
                {i === 0 && <Skeleton className="mt-2.5 h-6 w-[77px] rounded-xl" />}
              </div>
            </article>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <SectionTitle title="▶ 조회 속도가 빠른 신규 리뷰 영상 TOP 3" />
      {videos?.length ? (
        <div className="mt-[15px] grid grid-cols-1 items-start gap-4 md:grid-cols-3">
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
