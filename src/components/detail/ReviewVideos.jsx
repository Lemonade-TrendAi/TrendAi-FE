import { useState } from "react";
import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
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
        <a
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(video.channelName)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-[13px] leading-[1.5] text-primary hover:underline"
        >
          {video.channelName}
        </a>
        <p className="mt-1.5 text-xs leading-[1.5] text-ink-5">
          업로드 {video.uploadDaysAgo}일차 · 조회수 {formatViews(video.viewCount)}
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
export default function ReviewVideos({ videos }) {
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
