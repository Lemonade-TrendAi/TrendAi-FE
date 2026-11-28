import Skeleton from "@/components/common/Skeleton";

// 후보 카드 로딩 모양 (Figma 시안 없음: 임의로 만든 것). CandidateCard와 같은 크기와 칸 구성이라 로딩이 끝나도 레이아웃이 튀지 않는다.
// "현재 단계", "트렌드 지수", "예상 정점" 같은 글자는 그대로 두고 값만 회색 블록으로 비운다.
export default function CandidateCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="relative flex h-[420px] flex-col rounded-xl border border-bd-line bg-white px-[19px] pt-[19px] pb-[18px] shadow-[0px_3px_12px_rgba(16,32,51,0.05)]"
    >
      <div className="h-6">
        <Skeleton className="h-6 w-[68px] rounded-[5px]" />
      </div>
      <div className="mt-[9px] flex h-[37px] items-center">
        <Skeleton className="h-6 w-[55%] rounded-md" />
      </div>

      <div className="mt-[11px] flex h-9 items-center justify-between rounded-md bg-bd-field px-3">
        <span className="text-xs leading-[19px] text-bd-faint">현재 단계</span>
        <Skeleton className="h-6 w-[78px] rounded-[5px]" />
      </div>

      <p className="mt-4 text-xs leading-[19px] text-bd-faint">트렌드 지수</p>
      <div className="-mt-px grid grid-cols-[211px_1fr] items-center">
        <div className="flex h-[47px] items-center">
          <Skeleton className="h-8 w-16 rounded-md" />
        </div>
        <Skeleton className="h-4 w-[69px] rounded" />
      </div>

      <div className="-mt-[3px] flex h-[25px] items-center justify-between">
        <span className="text-xs leading-[19px] text-bd-faint">예상 정점</span>
        <Skeleton className="h-4 w-14 rounded" />
      </div>

      <Skeleton className="mt-[13px] h-11 rounded-[7px]" />
      <div className="mt-[13px] flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-[60%] rounded" />
      </div>

      <Skeleton className="mt-auto h-9 rounded-md" />
    </article>
  );
}
