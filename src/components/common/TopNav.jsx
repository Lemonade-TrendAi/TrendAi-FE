import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/api";
import clock16 from "@/assets/icons/clock-16.svg";
import clock16Active from "@/assets/icons/clock-16-active.svg";
import settingsIcon from "@/assets/icons/settings.svg";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";

// 상단 내비게이션: 로고, 분석 히스토리(아이콘 드롭다운), 발주 설정
export default function TopNav() {
  const navigate = useNavigate();
  const { history, currentKeyword } = useSearchHistory();
  const { openModal } = useOrderSettings();
  const [historyOpen, setHistoryOpen] = useState(false);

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
    <header className="fixed top-0 left-0 z-40 flex h-16 w-full items-center justify-between border-b border-border bg-surface px-8 print:hidden">
      <Link to="/" className="font-logo text-[21.6px] leading-[1.45] font-bold tracking-[-0.648px] text-ink-1">
        JETTAE
      </Link>

      <nav className="flex items-center gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setHistoryOpen((v) => !v)}
            aria-expanded={historyOpen}
            aria-label="분석 히스토리"
            className={`flex size-10 cursor-pointer items-center justify-center rounded-lg ${
              historyOpen ? "bg-tag" : "hover:bg-bg"
            }`}
          >
            <img src={historyOpen ? clock16Active : clock16} alt="" className="size-[18px]" />
          </button>

          {historyOpen && (
            <>
              <div role="presentation" onClick={() => setHistoryOpen(false)} className="fixed inset-0 z-30" />
              <ul className="absolute top-12 left-0 z-40 max-h-80 w-64 overflow-y-auto rounded-lg border border-border bg-surface p-2 shadow-lg">
                {history.length === 0 && (
                  <li className="px-2 py-2 text-[13px] leading-5 text-ink-6">아직 검색 기록이 없어요</li>
                )}
                {history.map((query) => {
                  const active = query === currentKeyword;
                  return (
                    <li key={query}>
                      <button
                        type="button"
                        onClick={() => {
                          openHistory(query);
                          setHistoryOpen(false);
                        }}
                        className={`relative flex h-9 w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-lg px-2 text-left text-sm leading-[21px] ${
                          active ? "bg-tag font-bold text-primary" : "text-ink-2 hover:bg-bg"
                        }`}
                      >
                        <img src={active ? clock16Active : clock16} alt="" className="size-4 shrink-0" />
                        <span className="truncate">{query}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </nav>

      <button
        type="button"
        onClick={openModal}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm leading-[21px] text-ink-2 hover:bg-bg"
      >
        <img src={settingsIcon} alt="" className="size-[18px]" />
        발주 설정
      </button>
    </header>
  );
}
