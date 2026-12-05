import { Link, useNavigate } from "react-router-dom";
import errorWarning from "@/assets/icons/error-warning.svg";
import errorRefresh from "@/assets/icons/error-refresh.svg";
import errorHome from "@/assets/icons/error-home.svg";

// 공용 오류 카드. variant에 따라 아이콘/문구/버튼이 자동으로 정해지고, title/description으로 문구만 바꿀 수도 있다.
//  variant: 'server'(기본) | 'notFound' | 'forbidden' | 'crash'
//  onRetry: 'server'에서만 쓴다. 넘기지 않으면 "다시 시도" 버튼이 사라진다 (retryable: false일 때)
const VARIANTS = {
  server: {
    icon: "warning",
    title: "일시적으로 데이터를 불러올 수 없습니다",
    description: ["서버 연결에 문제가 있거나, 아직 수집 데이터가", "준비되지 않았을 수 있어요."],
  },
  notFound: {
    icon: "search",
    title: "페이지를 찾을 수 없습니다",
    description: ["요청하신 주소가 잘못되었거나, 삭제되어", "더 이상 존재하지 않는 페이지입니다."],
  },
  forbidden: {
    icon: "lock",
    title: "접근 권한이 없습니다",
    description: ["관리자 권한이 필요한 페이지입니다.", "로그인 계정 권한을 확인해 주세요."],
  },
  crash: {
    icon: "warning",
    title: "화면을 표시하는 중 문제가 발생했습니다",
    description: ["일시적인 화면 오류가 발생했습니다.", "새로고침 후 다시 이용해 주세요."],
  },
};

// Figma 아이콘은 가장자리 선 두께만큼 상자 밖으로 살짝 나가 있어서, Figma 좌표 그대로 놓는다.
function FigmaIcon({ src, box, left, top, width, height }) {
  return (
    <span className="relative shrink-0" style={{ width: box, height: box }} aria-hidden="true">
      <img src={src} alt="" className="absolute max-w-none" style={{ left, top, width, height }} />
    </span>
  );
}

const svgProps = {
  fill: "none",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

// 배지 안의 큰 아이콘 (32×32)
export function BadgeIcon({ name }) {
  if (name === "search") {
    return (
      <svg viewBox="0 0 32 32" className="size-8 stroke-primary" {...svgProps}>
        <circle cx="14" cy="14" r="8" />
        <path d="M20 20L26 26" />
      </svg>
    );
  }
  if (name === "lock") {
    return (
      <svg viewBox="0 0 32 32" className="size-8 stroke-primary" {...svgProps}>
        <rect x="7" y="14" width="18" height="12" rx="2.5" />
        <path d="M11 14V10.5a5 5 0 0 1 10 0V14M16 20V20.01" />
      </svg>
    );
  }
  // warning (Figma 원본 아이콘)
  return <FigmaIcon src={errorWarning} box={32} left={2.17} top={3.97} width={27.67} height={24.93} />;
}

// 버튼 안의 작은 아이콘 (18×18). 초록 버튼 위의 집 아이콘은 흰색이어야 해서 직접 그린 것을 쓴다.
function ButtonIcon({ name, primary }) {
  if (name === "refresh") return <FigmaIcon src={errorRefresh} box={18} left={2.1} top={1.6} width={13.8} height={14.8} />;
  if (name === "home") {
    if (!primary) return <FigmaIcon src={errorHome} box={18} left={1.35} top={1.35} width={15.3} height={15.3} />;
    return (
      <svg viewBox="0 0 18 18" className="size-[18px] stroke-white" {...svgProps}>
        <path d="M2.25 7L9 2.25 15.75 7M3.75 6.5V15.75h10.5V6.5M6.75 15.75v-6h4.5v6" />
      </svg>
    );
  }
  if (name === "back") {
    return (
      <svg viewBox="0 0 18 18" className="size-[18px] stroke-ink-3" {...svgProps}>
        <path d="M14.5 9H3.5M8 4.5L3.5 9 8 13.5" />
      </svg>
    );
  }
  return null;
}

function ActionButton({ action, primary }) {
  const style = primary
    ? "h-12 bg-primary text-[15px] leading-[23px] font-bold text-white"
    : "h-11 border border-border bg-surface text-sm leading-[21px] text-ink-3";
  const className = `flex w-[200px] cursor-pointer items-center justify-center gap-2 rounded-[10px] whitespace-nowrap ${style}`;
  const content = (
    <>
      <ButtonIcon name={action.icon} primary={primary} />
      {action.label}
    </>
  );
  return action.to ? (
    <Link to={action.to} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={action.onClick} className={className}>
      {content}
    </button>
  );
}

// 서버가 보낸 오류 코드(error.code)별 안내 문구. 목록에 없는 코드는 기본 문구를 쓴다.
const CODE_MESSAGES = {
  DATA_NOT_READY: {
    title: "데이터를 준비하는 중이에요",
    description: ["아직 오늘 분석이 끝나지 않았어요.", "잠시 뒤에 다시 확인해 주세요."],
  },
  LLM_QUOTA_EXCEEDED: {
    title: "AI 분석 사용량을 초과했어요",
    description: ["잠시 뒤에 다시 시도해 주세요."],
  },
  KEYWORD_NOT_FOUND: {
    title: "분석 데이터가 없는 상품이에요",
    description: ["다른 상품을 선택해 주세요."],
  },
};

export default function ErrorStateCard({ variant = "server", title, description, onRetry, error }) {
  const navigate = useNavigate();
  const base = VARIANTS[variant] ?? VARIANTS.server;
  const byCode = CODE_MESSAGES[error?.code];
  const lines = description ? [].concat(description) : (byCode?.description ?? base.description);

  const home = { label: "메인 홈으로 돌아가기", icon: "home", to: "/" };
  const actions = {
    server: [onRetry && { label: "다시 시도", icon: "refresh", onClick: onRetry }, home],
    notFound: [home, { label: "이전 페이지로", icon: "back", onClick: () => navigate(-1) }],
    forbidden: [home],
    crash: [{ label: "페이지 새로고침", icon: "refresh", onClick: () => window.location.reload() }, home],
  }[VARIANTS[variant] ? variant : "server"].filter(Boolean);

  return (
    // 본문 영역의 정중앙에 카드를 놓는다
    <div className="flex flex-1 items-center justify-center py-8">
      <section
        role="alert"
        className="flex w-[560px] max-w-full flex-col items-center gap-6 rounded-2xl border border-border bg-surface px-12 py-16"
      >
        <div className="flex size-[72px] items-center justify-center rounded-full bg-tag">
          <BadgeIcon name={base.icon} />
        </div>

        <div className="flex w-full flex-col items-center gap-8">
          <div className="flex w-full flex-col items-center gap-2 text-center">
            <h1 className="w-full text-xl leading-[30px] font-bold text-ink-1">{title ?? byCode?.title ?? base.title}</h1>
            <div className="w-full text-sm text-ink-note">
              {lines.map((line) => (
                <p key={line} className="leading-[22.4px]">
                  {line}
                </p>
              ))}
            </div>
          </div>

          {/* 첫 버튼은 Primary(초록), 나머지는 Secondary(흰색 테두리). 버튼이 하나뿐이면 그 버튼이 Primary */}
          <div className="flex flex-col items-center gap-3">
            {actions.map((action, i) => (
              <ActionButton key={action.label} action={action} primary={i === 0} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
