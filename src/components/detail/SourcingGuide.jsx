import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import useSourcing from "@/hooks/useSourcing";

const labelOf = (type) => SUPPLY_OPTIONS.find((o) => o.type === type)?.label ?? type;

// 소싱 도우미 (V2 /api/sourcing): 어떤 공급 방식이 되는지, 무엇을 확인해야 하는지 알려준다.
//  - constraints[].confirmed가 false면 공급 방식을 빼지 않고 "확인 필요"로만 보여 준다
//  - 안내가 아직 없거나(503) 불러오지 못하면 상세 페이지 전체를 막지 않고 이 카드만 조용한 안내로 바꾼다
// keywordId(시즌 상품) 또는 productKey(피드 상품) 중 하나를 넣는다.
export default function SourcingGuide({ keywordId, productKey, sourcing }) {
  // sourcing: 부모가 이미 불러온 결과 { data, state }. 없으면 여기서 직접 불러온다
  const own = useSourcing({ keywordId, productKey, enabled: !sourcing });
  const { data, state } = sourcing ?? own;

  const title = <SectionTitle title="소싱 도우미" description="공급 방식 제약과 구매 전에 확인할 것을 알려드려요." />;

  if (state === "loading") {
    return (
      <Card className="px-[23px] pt-[23px] pb-6" aria-busy="true">
        {title}
        <Skeleton className="mt-4 h-20 w-full rounded-lg" />
      </Card>
    );
  }
  if (state !== "done" || !data) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6">
        {title}
        <p className="mt-4 text-sm text-ink-5">
          {state === "empty" ? "이 상품의 소싱 안내를 준비하고 있어요." : "소싱 안내를 불러오지 못했어요."}
        </p>
      </Card>
    );
  }

  const constraints = data.constraints ?? [];
  const notes = data.notes ?? [];
  const checklist = data.checklist ?? [];
  const en = data.searchTerms?.en ?? [];
  const zh = data.searchTerms?.zh ?? [];

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <div className="flex items-start justify-between gap-3">
        {title}
        {data.textSource === "AI" && (
          <span className="shrink-0 rounded-md bg-tag px-2 py-0.5 text-[11px] font-bold text-ink-4">AI 작성</span>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {/* 핵심 요약: 한 줄 이유 + 참고 사항 */}
        {(data.reason || notes.length > 0) && (
          <Block title="요약" tone="highlight">
            {data.reason && <p className="text-sm leading-[1.6] font-bold text-ink-1">{data.reason}</p>}
            {notes.length > 0 && (
              <ul className={`flex flex-col gap-1 text-[13px] leading-[1.6] text-ink-3 ${data.reason ? "mt-2" : ""}`}>
                {notes.map((n) => (
                  <li key={n} className="flex gap-2">
                    <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ink-5" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </Block>
        )}

        {/* 공급 방식 + 제약을 나란히 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Block title="쓸 수 있는 공급 방식">
            <div className="flex flex-wrap gap-1.5">
              {(data.allowedModes ?? []).map((m) => (
                <span key={m} className="rounded-md bg-ink-1 px-2.5 py-1 text-[13px] font-bold text-white">
                  {labelOf(m)}
                </span>
              ))}
            </div>
            {data.delayCheck && <p className="mt-2 text-xs leading-[1.5] text-warn">판매 시작이 +α일 늦어질 수 있어요 · 확인 필요</p>}
          </Block>

          <Block title="공급 제약">
            {constraints.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {constraints.map((c) => (
                  <span
                    key={c.code}
                    className={`rounded-md px-2.5 py-1 text-[13px] font-bold ${
                      c.confirmed ? "bg-tag text-ink-2" : "border border-warn bg-warn-soft text-warn"
                    }`}
                  >
                    {c.label}
                    {!c.confirmed && " · 확인 필요"}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-ink-5">알려진 제약이 없어요.</p>
            )}
          </Block>
        </div>

        {(en.length > 0 || zh.length > 0) && (
          <Block title="해외 검색어">
            <div className="flex flex-col gap-2">
              {en.length > 0 && <TermRow label="영어" terms={en} urlOf={ALIBABA_URL} where="알리바바" />}
              {zh.length > 0 && <TermRow label="중국어" terms={zh} urlOf={C1688_URL} where="1688" />}
            </div>
          </Block>
        )}

        {checklist.length > 0 && (
          <Block title="공급처에 확인할 것">
            <ul className="flex flex-col gap-2">
              {checklist.map((c) => (
                <li key={c} className="flex items-start gap-2.5 text-[13px] leading-[1.6] text-ink-2">
                  <span className="mt-[3px] size-4 shrink-0 rounded border border-ink-6 bg-surface" aria-hidden="true" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>
    </Card>
  );
}

// 소싱 도우미 안의 한 칸: 작은 제목 + 내용. tone="highlight"면 조금 진한 회색 바탕으로 눈에 띄게 한다.
function Block({ title, tone, children }) {
  return (
    <section className={`rounded-xl px-4 py-3.5 ${tone === "highlight" ? "bg-tint" : "bg-surface-soft"}`}>
      <h3 className="mb-2 text-xs font-bold text-ink-4">{title}</h3>
      {children}
    </section>
  );
}

// 검색어를 누르면 바로 검색 페이지가 새 탭으로 열린다 (영어 → 알리바바, 중국어 → 1688)
// 1688은 검색어 글자 인코딩을 charset=utf8로 알려 준다 (직접 열어서 확인 필요)
const ALIBABA_URL = (term) => `https://www.alibaba.com/trade/search?SearchText=${encodeURIComponent(term)}`;
const C1688_URL = (term) => `https://s.1688.com/selloffer/offer_search.htm?keywords=${encodeURIComponent(term)}&charset=utf8`;

// 검색어 한 줄: 언어 라벨 + 검색어 칩들 (칩을 누르면 해당 사이트에서 검색)
function TermRow({ label, terms, urlOf, where }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-1 w-[44px] shrink-0 text-[11px] text-ink-5">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {terms.map((term) => (
          <a
            key={term}
            href={urlOf(term)}
            target="_blank"
            rel="noopener noreferrer"
            title={`${where}에서 "${term}" 검색 (새 탭)`}
            className="rounded-md border border-border bg-surface px-2.5 py-1 text-[13px] text-ink-2 transition-colors hover:border-ink-3 hover:bg-surface-soft"
          >
            {term} <span aria-hidden className="text-ink-5">↗</span>
          </a>
        ))}
      </div>
    </div>
  );
}
