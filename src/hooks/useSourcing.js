import { useEffect, useState } from "react";
import { api } from "@/api";

// 소싱 도우미(V2 /api/sourcing) 불러오기. keywordId(시즌 상품) 또는 productKey(피드 상품) 중 하나를 넣는다.
// state: loading | done | empty(503, 아직 준비 안 됨) | error
// enabled가 false면 부르지 않는다 (이미 불러온 값을 부모에게서 받아 쓰는 경우).
export default function useSourcing({ keywordId, productKey, enabled = true }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setState("loading");
    api
      .getSourcing(keywordId ?? undefined, productKey)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setState("done");
      })
      .catch((e) => alive && setState(e?.code === "DATA_NOT_READY" || e?.status === 503 ? "empty" : "error"));
    return () => {
      alive = false;
    };
  }, [keywordId, productKey, enabled]);

  return { data, state };
}
