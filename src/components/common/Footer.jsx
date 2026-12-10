// variant="brand"  : 오른쪽 아래 작은 브랜드 문구 (메인 홈)
// variant="notice" : 왼쪽 아래 분석 참고용 안내 + 저작권 (상세 분석)
// variant="board"  : 구분선 + 참고용 안내 + (갱신 정보 / 저작권) 한 줄 (후보 보드)
export default function Footer({ variant = "brand" }) {
  if (variant === "board") {
    return (
      <footer className="mt-auto pt-6">
        <div className="flex flex-col gap-3 border-t border-bd-rule pt-4">
          <p className="text-xs leading-[19px] text-bd-faint">※ 본 분석 결과는 참고용 정보이며, 최종 발주 판단은 셀러에게 있습니다.</p>
          <div className="flex flex-wrap items-center justify-between gap-y-2 text-[11px] leading-[17px] whitespace-nowrap text-bd-faint">
            <p>매일 19:00 KST 갱신 · 증가 비율 기준</p>
            <p>© 2026 트렌드AI · Jettae (팀 레몬에이드)</p>
          </div>
        </div>
      </footer>
    );
  }

  if (variant === "notice") {
    return (
      <footer className="mt-auto pt-2 pb-6">
        <p className="text-xs leading-[1.5] text-ink-6">※ 본 분석 결과는 참고용 정보이며, 최종 발주 판단은 셀러에게 있습니다.</p>
        <p className="mt-[7px] text-[11px] leading-[1.5] text-ink-7">© 2026 트렌드AI · Jettae (팀 레몬에이드)</p>
      </footer>
    );
  }

  return (
    <footer className="mt-auto pt-4 text-right text-[11px] leading-[17px] text-ink-6">
      <span className="font-logo font-bold tracking-[-0.02em] text-ink-5">JETTAE</span> · TrendAI · AI-powered insights
    </footer>
  );
}
