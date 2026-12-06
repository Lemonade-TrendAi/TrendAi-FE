import { useEffect, useState } from "react";
import { api } from "@/api";

// 발주 타임라인(V2 ⑬) 불러오기. 결론 배너·공급 방식 비교·수요 곡선이 같은 응답을 쓰므로 상세 페이지에서 한 번만 부른다.
// 준비 기간(prepDays)이 바뀌면 서버가 판정을 다시 계산해서 다시 불러온다. 실패해도 페이지 전체는 막지 않는다.
// state: loading | done | error
export default function useTimeline(keywordId, prepDays, asOf) {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    if (keywordId == null) return; // 아직 지원 상품인지 모를 때는 부르지 않는다
    let alive = true;
    setState("loading");
    api
      .getTimeline(keywordId, prepDays, asOf)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setState("done");
      })
      .catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, [keywordId, prepDays, asOf]);

  return { data, state };
}
