import Card from "@/components/common/Card";
import Sparkline from "@/components/common/Sparkline";
import { STAGE_LABEL } from "@/constants/ui";
import { formatChange } from "@/utils/format";

// 키워드 이름 + 현재 단계 + 오른쪽 트렌드 지수 박스(최근 7일 그래프)
export default function KeywordHeader({ analysis }) {
  const { name, category, stage, trendScore, scoreChangeRate, trendScoreHistory } = analysis;
  const up = (scoreChangeRate ?? 0) >= 0;
  const scores = trendScoreHistory?.scores ?? [];

  return (
    <Card className="flex justify-between p-[23px]">
      <div className="pt-[11px]">
        <span className="inline-block rounded-xl bg-tag px-3 py-1 text-xs leading-[1.5] font-bold text-primary">
          겨울 {category}
        </span>
        <div className="mt-[15px] flex items-center">
          <h1 className="text-[28px] leading-[1.5] font-bold text-ink-1">{name}</h1>
          <div className="relative top-[5px] ml-10 flex items-center">
            <span className="text-sm leading-[1.5] text-ink-5">현재 단계:</span>
            <span className="ml-[17px] rounded-md bg-primary px-3.5 py-1 text-[13px] leading-[1.5] font-bold text-white">
              {STAGE_LABEL[stage] ?? stage}
            </span>
          </div>
        </div>
      </div>

      <div className="relative h-[146px] w-[325px] shrink-0 rounded-xl bg-surface-soft px-7 pt-[17px]">
        <p className="text-xs leading-[1.5] text-ink-5">트렌드 지수</p>
        <p className="flex items-baseline gap-2">
          <span className="text-[40px] leading-[1.5] font-bold text-primary">{trendScore ?? "-"}</span>
          <span className="text-xl leading-[1.5] text-ink-2">점</span>
        </p>
        {scoreChangeRate != null && (
          <p className={`mt-[9px] text-[13px] leading-[1.5] ${up ? "text-rise" : "text-fall"}`}>
            {formatChange(scoreChangeRate)} (전일 대비)
          </p>
        )}
        {scores.length >= 2 && (
          <Sparkline
            data={scores.slice(-7)}
            trend={up ? "up" : "down"}
            height={27}
            className="absolute top-[60px] right-7"
          />
        )}
      </div>
    </Card>
  );
}
