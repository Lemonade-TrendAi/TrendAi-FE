import { useEffect, useState } from "react";
import { api } from "@/api";
import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";

const labelOf = (type) => SUPPLY_OPTIONS.find((o) => o.type === type)?.label ?? type;

// 소싱 도우미 (V2 /api/sourcing): 어떤 공급 방식이 되는지, 무엇을 확인해야 하는지 알려준다.
//  - constraints[].confirmed가 false면 공급 방식을 빼지 않고 "확인 필요"로만 보여 준다
//  - 안내가 아직 없거나(503) 불러오지 못하면 상세 페이지 전체를 막지 않고 이 카드만 조용한 안내로 바꾼다
export default function SourcingGuide({ keywordId }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading"); // loading | done | empty | error

  useEffect(() => {
    let alive = true;
    setState("loading");
    api
      .getSourcing(keywordId)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setState("done");
      })
      .catch((e) => alive && setState(e?.code === "DATA_NOT_READY" || e?.status === 503 ? "empty" : "error"));
    return () => {
      alive = false;
    };
  }, [keywordId]);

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

      <dl className="mt-4 flex flex-col gap-4 text-sm leading-[1.6]">
        <div>
          <dt className="text-xs text-ink-5">쓸 수 있는 공급 방식</dt>
          <dd className="mt-1 flex flex-wrap gap-1.5">
            {(data.allowedModes ?? []).map((m) => (
              <span key={m} className="rounded-md bg-tag px-2.5 py-1 text-[13px] font-bold text-ink-2">
                {labelOf(m)}
              </span>
            ))}
            {data.delayCheck && <span className="px-1 py-1 text-[13px] text-warn">판매 시작 +α일, 확인 필요</span>}
          </dd>
        </div>

        {constraints.length > 0 && (
          <div>
            <dt className="text-xs text-ink-5">공급 제약</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {constraints.map((c) => (
                <span
                  key={c.code}
                  className={`rounded-md px-2.5 py-1 text-[13px] font-bold ${
                    c.confirmed ? "bg-ink-1 text-white" : "border border-warn bg-warn-soft text-warn"
                  }`}
                >
                  {c.label}
                  {!c.confirmed && " · 확인 필요"}
                </span>
              ))}
            </dd>
          </div>
        )}

        {data.reason && <p className="text-ink-2">{data.reason}</p>}

        {notes.length > 0 && (
          <ul className="list-disc pl-5 text-ink-3">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}

        {(en.length > 0 || zh.length > 0) && (
          <div>
            <dt className="text-xs text-ink-5">해외 검색어</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {[...en, ...zh].map((term) => (
                <span key={term} className="rounded-md border border-border px-2.5 py-1 text-[13px] text-ink-2">
                  {term}
                </span>
              ))}
            </dd>
          </div>
        )}

        {checklist.length > 0 && (
          <div>
            <dt className="text-xs text-ink-5">공급처에 확인할 것</dt>
            <dd className="mt-1">
              <ul className="list-disc pl-5 text-ink-2">
                {checklist.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
