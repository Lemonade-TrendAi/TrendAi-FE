import { useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "@/api";
import plusIcon from "@/assets/icons/plus.svg";
import clock14 from "@/assets/icons/clock-14.svg";
import clock16 from "@/assets/icons/clock-16.svg";
import clock16Active from "@/assets/icons/clock-16-active.svg";
import settingsIcon from "@/assets/icons/settings.svg";
import Button from "@/components/common/Button";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import useTheme from "@/hooks/useTheme";

// 왼쪽 사이드바: 로고, 새 트렌드 검색, 분석 히스토리, 발주 설정
export default function Sidebar({ open = false, onClose }) {
  const navigate = useNavigate();
  const onBoard = useLocation().pathname.startsWith("/result");
  const { history, currentKeyword } = useSearchHistory();
  const { openModal } = useOrderSettings();
  const { theme, toggle } = useTheme();

  // 히스토리에는 검색어 글자만 저장돼 있어서, 키워드 목록(이름/별칭)에서 상품 id를 찾는다.
  // 목록은 처음 눌렀을 때 한 번만 불러와 기억해 둔다.
  const keywordsRef = useRef(null);
  const loadKeywords = () => {
    keywordsRef.current ??= api
      .getKeywords()
      .then((data) => data?.keywords ?? [])
      .catch(() => {
        keywordsRef.current = null; // 실패하면 다음에 다시 시도
        return [];
      });
    return keywordsRef.current;
  };
  const normalize = (text) => text.replace(/\s+/g, "").toLowerCase();

  // 키워드와 이름이 같으면 상세 분석(/detail/:id)으로, 문장 검색 기록처럼 맞는 상품이 없으면 후보 보드(/result)로 간다
  const openHistory = async (query) => {
    const keywords = await loadKeywords();
    const target = normalize(query);
    const found = keywords.find((k) => [k.name, ...(k.aliases ?? [])].some((n) => normalize(n) === target));
    if (found) navigate(`/detail/${found.keywordId}`);
    else navigate("/result", { state: { query } });
  };

  return (
    <>
      {open && <div role="presentation" onClick={onClose} className="fixed inset-0 z-30 bg-black/40 md:hidden" />}
      <aside
        className={`fixed top-0 left-0 z-40 flex h-screen w-[220px] flex-col border-r border-border bg-surface pt-[27px] pb-[21px] transition-transform duration-200 md:translate-x-0 print:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
      <Link
        to="/"
        onClick={onClose}
        className="mx-6 block h-[31.5px] font-logo text-[21.6px] leading-[1.45] font-bold tracking-[-0.648px] text-ink-1"
      >
        JETTAE
      </Link>

      <div className="mt-[30px] px-4">
        <Button
          icon={plusIcon}
          align="start"
          onClick={() => {
            navigate("/");
            onClose?.();
          }}
          className="w-full gap-2 px-3.5"
        >
          새 트렌드 검색
        </Button>
      </div>

      <div className="mt-2 px-4">
        <Link
          to="/result"
          onClick={onClose}
          aria-current={onBoard ? "page" : undefined}
          className={`flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-sm leading-[21px] ${
            onBoard ? "bg-tag font-bold text-primary" : "text-ink-2 hover:bg-bg"
          }`}
        >
          <svg viewBox="0 0 18 18" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="2" y="2" width="5.5" height="5.5" rx="1" />
            <rect x="10.5" y="2" width="5.5" height="5.5" rx="1" />
            <rect x="2" y="10.5" width="5.5" height="5.5" rx="1" />
            <rect x="10.5" y="10.5" width="5.5" height="5.5" rx="1" />
          </svg>
          후보 보드
        </Link>
      </div>

      <div className="mt-8 flex items-center justify-between pr-[27px] pl-6 text-xs leading-[18px] text-ink-5">
        <span>분석 히스토리</span>
        <img src={clock14} alt="" className="size-3.5" />
      </div>

      <ul className="mt-4 flex flex-col gap-2 px-4">
        {history.length === 0 && <li className="px-2 text-[13px] leading-5 text-ink-6">아직 검색 기록이 없어요</li>}
        {history.map((query) => {
          const active = query === currentKeyword;
          return (
            <li key={query}>
              <button
                type="button"
                onClick={() => {
                  openHistory(query);
                  onClose?.();
                }}
                className={`relative flex h-9 w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-lg px-2 text-left text-sm leading-[21px] ${
                  active ? "bg-tag font-bold text-primary" : "text-ink-2 hover:bg-bg"
                }`}
              >
                {active && <span className="absolute top-0 left-0 h-9 w-[3px] bg-primary" />}
                <img src={active ? clock16Active : clock16} alt="" className="size-4 shrink-0" />
                <span className="truncate">{query}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto">
        <div className="mx-4 h-px bg-divider" />
        <div className="mt-4 px-4">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              openModal();
            }}
            className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm leading-[21px] text-ink-2 hover:bg-bg"
          >
            <img src={settingsIcon} alt="" className="size-[18px]" />
            발주 설정
          </button>
        </div>
        <div className="mt-1 px-4">
          <button
            type="button"
            onClick={toggle}
            aria-pressed={theme === "dark"}
            className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm leading-[21px] text-ink-2 hover:bg-bg"
          >
            {theme === "dark" ? (
              <svg
                viewBox="0 0 18 18"
                className="size-[18px] shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="4" />
                <path
                  strokeLinecap="round"
                  d="M9 1v2M9 15v2M1 9h2M15 9h2M3.5 3.5l1.4 1.4M13.1 13.1l1.4 1.4M3.5 14.5l1.4-1.4M13.1 4.9l1.4-1.4"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 18 18"
                className="size-[18px] shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.5 10.5A6.5 6.5 0 0 1 7.5 2.5 6.5 6.5 0 1 0 15.5 10.5Z"
                />
              </svg>
            )}
            {theme === "dark" ? "라이트 모드" : "다크 모드"}
          </button>
        </div>
        <p className="mt-4 px-6 text-[11px] leading-[17px] text-ink-6">AI로 읽는, 다음 트렌드</p>
      </div>
      </aside>
    </>
  );
}
