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
// airBanned: 항공이 AIR_BANNED(배터리 등 항공 불가)인 상품이면, 서버 체크리스트 끝에 통관 안내 2줄을 고정 문구로 더한다(서버 값이 아니라 "참고" 표시).
// 아래 "수입 전 공통 확인사항"은 상품·서버 응답과 무관한 고정 안내라서 데이터가 준비됐을 때 항상 보여 준다. 상품 종류를 추측하는 로직은 넣지 않는다.
const BATTERY_NOTES = ["UN38.3 시험성적서·MSDS 준비 여부", "해운도 위험물(IMDG) 신고 대상이에요"];
const COMMON_NOTES = [
  "판매용은 사업자 명의로 일반 수입신고가 필요해요 (개인 면세 통관 불가)",
  "KC 인증번호는 제품안전정보센터에서 직접 조회해 보세요",
  "캐릭터·브랜드 상품은 정품 유통 경로인지 확인하세요",
];
export default function SourcingGuide({ keywordId, productKey, sourcing, airBanned = false }) {
  // sourcing: 부모가 이미 불러온 결과 { data, state }. 없으면 여기서 직접 불러온다
  const own = useSourcing({ keywordId, productKey, enabled: !sourcing });
  const { data, state } = sourcing ?? own;

  const title = <SectionTitle titleClassName="text-2xl leading-8" title="소싱 도우미" description="공급 방식 제약과 구매 전에 확인할 것을 알려드려요." />;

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
      {title}

      <div className="mt-5 flex flex-col gap-4">
        {/* 핵심 요약: 한 줄 이유 + 참고 사항 */}
        {(data.reason || notes.length > 0) && (
          <Block title="요약" tone="highlight">
            {data.reason && <p className="text-base leading-[1.6] font-bold text-ink-1">{data.reason}</p>}
            {notes.length > 0 && (
              <ul className={`flex flex-col gap-1 text-sm leading-[1.65] text-ink-3 ${data.reason ? "mt-2.5" : ""}`}>
                {notes.map((n) => (
                  <li key={n} className="flex gap-2">
                    <span className="mt-[10px] size-1.5 shrink-0 rounded-full bg-ink-5" />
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
                <span key={m} className="rounded-full bg-ink-1 px-3.5 py-1.5 text-sm font-bold text-white">
                  {labelOf(m)}
                </span>
              ))}
            </div>
            {data.delayCheck && <p className="mt-2 text-[13px] leading-[1.5] text-warn">판매 시작이 +α일 늦어질 수 있어요 · 확인 필요</p>}
          </Block>

          <Block title="공급 제약">
            {constraints.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {constraints.map((c) => (
                  <span
                    key={c.code}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${
                      c.confirmed ? "bg-surface text-ink-2 ring-1 ring-border" : "border border-warn bg-warn-soft text-warn"
                    }`}
                  >
                    {c.label}
                    {!c.confirmed && " · 확인 필요"}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-5">알려진 제약이 없어요.</p>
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

        {(checklist.length > 0 || airBanned) && (
          <Block title="공급처에 확인할 것">
            <ul className="flex flex-col gap-2">
              {checklist.map((c) => (
                <CheckItem key={c}>{c}</CheckItem>
              ))}
              {/* 배터리 등 항공 불가 상품 전용 고정 안내: 서버 체크리스트와 구분되게 점선 테두리 + "참고" 라벨 */}
              {airBanned &&
                BATTERY_NOTES.map((c) => (
                  <CheckItem key={c} note>
                    {c}
                  </CheckItem>
                ))}
            </ul>
          </Block>
        )}

        <Block
          title={
            <>
              수입 전 공통 확인사항 <span className="ml-1.5 text-xs font-medium text-ink-5">일반 안내 · 상품마다 다를 수 있어요</span>
            </>
          }
        >
          <ul className="flex flex-col gap-2">
            {COMMON_NOTES.map((c) => (
              <CheckItem key={c}>{c}</CheckItem>
            ))}
          </ul>
        </Block>
      </div>
    </Card>
  );
}

// 체크리스트 한 줄. note면 고정 참고 안내라는 뜻으로 점선 테두리 박스 + 작은 "참고" 라벨을 붙여 서버가 준 줄과 구분한다
function CheckItem({ note = false, children }) {
  return (
    <li
      className={`flex items-start gap-3 text-[15px] leading-[1.6] text-ink-2 ${
        note ? "-mx-2 rounded-lg border border-dashed border-warn/60 bg-warn-soft/40 px-2 py-1.5" : ""
      }`}
    >
      <span className="mt-[3px] size-[18px] shrink-0 rounded-md border-2 border-ink-6 bg-surface" aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
      {note && <span className="mt-[3px] shrink-0 rounded-full bg-warn-soft px-2 py-0.5 text-[11px] leading-none font-bold text-warn">참고</span>}
    </li>
  );
}

// 소싱 도우미 안의 한 칸: 작은 제목 + 내용. tone="highlight"면 조금 진한 회색 바탕으로 눈에 띄게 한다.
function Block({ title, tone, children }) {
  return (
    <section className={`rounded-2xl px-5 py-4 ${tone === "highlight" ? "bg-tint" : "bg-surface-soft ring-1 ring-border/60"}`}>
      <h3 className="mb-3 text-sm font-bold text-ink-3">{title}</h3>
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
      <span className="mt-1.5 w-[48px] shrink-0 text-xs font-semibold text-ink-5">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {terms.map((term) => (
          <a
            key={term}
            href={urlOf(term)}
            target="_blank"
            rel="noopener noreferrer"
            title={`${where}에서 "${term}" 검색 (새 탭)`}
            className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm text-ink-2 transition-colors hover:border-ink-3 hover:bg-surface-soft"
          >
            {term} <span aria-hidden className="text-ink-5">↗</span>
          </a>
        ))}
      </div>
    </div>
  );
}
