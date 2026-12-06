import { Link, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { label: "검색", path: "/search" },
  { label: "시즌 상품", path: "/products" },
  { label: "오늘 뜨는 상품", path: "/feed" },
  { label: "관심상품", path: "/result" },
  { label: "이용 가이드", path: "/guide" },
];

// 상단 내비게이션: 로고 + 검색/시즌 상품/오늘 뜨는 상품/관심상품/이용 가이드 텍스트 메뉴
// (/trending은 메뉴에 두지 않고, 시즌 상품 페이지의 "급상승 순위 보기" 링크와 홈 화면 카드로 들어온다)
export default function TopNav() {
  const { pathname } = useLocation();

  return (
    <header className="fixed top-0 left-0 z-40 flex h-16 w-full items-center border-b border-border bg-surface px-8 print:hidden">
      <div className="mx-auto flex w-full max-w-[1024px] items-center justify-center gap-10">
        <Link
          to="/"
          onClick={() => {
            // 이미 홈이면(같은 경로로 이동해도 스크롤은 그대로 유지되므로) 맨 위로 직접 스크롤한다
            if (pathname === "/") window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="font-logo text-[21.6px] leading-[1.45] font-bold tracking-[-0.648px] text-ink-1"
        >
          JETTAE
        </Link>

        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.path;
            const className = `flex h-16 cursor-pointer items-center border-b-2 px-3 text-sm leading-[21px] ${
              active ? "border-primary font-bold text-primary" : "border-transparent text-ink-2 hover:bg-bg"
            }`;

            return (
              <Link key={item.label} to={item.path} className={className}>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
