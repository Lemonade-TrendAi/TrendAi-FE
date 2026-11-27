import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/api";
import Button from "@/components/common/Button";
import PageHeader from "@/components/common/PageHeader";
import SearchInput from "@/components/common/SearchInput";
import Pill from "@/components/common/Pill";
import Sparkline from "@/components/common/Sparkline";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";

const PLACEHOLDER = "예: 배터리 손선풍기를 1688에서 구매하고 싶어";
const ALL = "전체";

// ── 검색 섹션 ─────────────────────────────────────────────
function SearchSection({ suggestions }) {
  const navigate = useNavigate();
  const { addHistory } = useSearchHistory();
  const [query, setQuery] = useState("");

  const search = (text) => {
    const q = text.trim();
    if (!q) return;
    addHistory(q);
    navigate("/result", { state: { query: q } });
  };

  return (
    <section className="mt-12 text-center">
      <h1 className="text-[28px] leading-[42px] font-bold text-ink-1">어떤 겨울 상품의 트렌드가 궁금하신가요?</h1>
      <SearchInput
        value={query}
        onChange={setQuery}
        onSubmit={search}
        placeholder={PLACEHOLDER}
        className="mx-auto mt-7 w-full max-w-[640px]"
      />
      {suggestions.length > 0 && (
        <div className="mt-[18px] flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm leading-[21px] text-ink-5">추천 검색어</span>
          {suggestions.map((name) => (
            <Pill key={name} onClick={() => search(name)}>
              #{name.replace(/\s/g, "")}
            </Pill>
          ))}
        </div>
      )}
    </section>
  );
}

// ── 상품 카드 ─────────────────────────────────────────────
function ChangeRate({ rate }) {
  const up = rate >= 0;
  return (
    <span className={`ml-auto text-[13px] leading-5 font-bold ${up ? "text-rise" : "text-fall"}`}>
      {up ? "↗ +" : "↘ "}
      {rate}%
    </span>
  );
}

function ProductCard({ item }) {
  return (
    <article className="relative flex h-[164px] flex-col justify-between rounded-xl bg-white px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-10 items-center justify-center rounded-md bg-primary text-xs leading-[18px] font-bold text-white">
            {item.rank}위
          </span>
          <span className="text-[13px] leading-5 text-ink-4">{item.category}</span>
          <ChangeRate rate={item.scoreChangeRate} />
        </div>
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <h3 className="text-lg leading-[27px] font-bold text-ink-1">{item.name}</h3>
          <Sparkline
            data={item.sparkline}
            trend={item.scoreChangeRate >= 0 ? "up" : "down"}
            className="mt-px shrink-0"
          />
        </div>
      </div>
      <div className="flex items-center">
        <span className="text-xs leading-[18px] text-ink-5">트렌드 지수</span>
        <span className="ml-[13px] text-xl leading-[30px] font-bold text-ink-1">{item.trendScore}점</span>
        <Link
          to={`/detail/${item.keywordId}`}
          className="ml-auto text-[13px] leading-5 whitespace-pre text-primary after:absolute after:inset-0"
        >
          {"리포트 보기  →"}
        </Link>
      </div>
    </article>
  );
}

// ── TOP 6 섹션 ────────────────────────────────────────────
function TrendingSection({ items, status, onRetry }) {
  const [category, setCategory] = useState(ALL);
  const categories = [ALL, ...new Set(items.map((item) => item.category))];
  const visible = category === ALL ? items : items.filter((item) => item.category === category);

  return (
    <section className="mt-[58px]">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl leading-[30px] font-bold text-ink-1">오늘의 급상승 상품 트렌드 TOP 6</h2>
          <p className="mt-[5px] text-[13px] leading-5 text-ink-5">지금 주목받는 상품 · 최근 24시간 기준</p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          {categories.map((name) => (
            <Pill key={name} variant="tab" active={category === name} onClick={() => setCategory(name)}>
              {name}
            </Pill>
          ))}
        </div>
      </div>

      {status === "error" && (
        <div className="mt-[18px] flex flex-col items-start gap-3">
          <p className="text-sm text-ink-5">트렌드 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <Button onClick={onRetry} className="px-5">
            다시 시도
          </Button>
        </div>
      )}
      <div className="mt-[18px] grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => (
          <ProductCard key={item.keywordId} item={item} />
        ))}
      </div>
    </section>
  );
}

// ── 메인 홈 페이지 ────────────────────────────────────────
export default function HomePage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getTrendingTop6()
      .then((data) => {
        if (!alive) return;
        setItems(data?.items ?? []);
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  return (
    <>
      <PageHeader pageName="홈" />
      <SearchSection suggestions={items.map((item) => item.name)} />
      <TrendingSection items={items} status={status} onRetry={() => setReloadKey((k) => k + 1)} />
    </>
  );
}
