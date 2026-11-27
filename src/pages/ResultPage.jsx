import { useLocation, useNavigate, Link } from "react-router-dom";
import Chip from "../components/Chip";
import JudgmentBadge from "../components/JudgmentBadge";
import boardData from "../../mock/board.json";
import parseData from "../../mock/input-parse.json";

const SUPPLY_LABEL = { DOMESTIC: "국내 도매", AIR: "항공", SEA: "해운" };

export default function ResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const query = location.state?.query || "";

  const chips = [
    { label: parseData.candidates[0]?.name || "전기요", type: "product" },
    { label: SUPPLY_LABEL[parseData.supplyType] || "국내 도매", type: "supply" },
    { label: `준비 ${parseData.prepDays}일`, type: "default" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <button
        onClick={() => navigate("/")}
        className="mb-6 text-sm text-text-secondary hover:text-primary"
      >
        ← 다시 검색
      </button>

      <h2 className="mb-1 text-xl font-bold">분석 결과</h2>
      <p className="mb-4 text-sm text-text-secondary">"{query}"</p>

      <div className="mb-6 flex flex-wrap gap-2">
        {chips.map((c, i) => (
          <Chip key={i} label={c.label} type={c.type} />
        ))}
      </div>

      <div className="mb-2 text-sm text-text-secondary">
        {boardData.dataAsOf} 기준 · {boardData.items.length}개 상품
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-bg">
              <th className="px-4 py-3 text-left font-medium text-text-secondary">상품</th>
              <th className="px-4 py-3 text-center font-medium text-text-secondary">트렌드</th>
              <th className="px-4 py-3 text-center font-medium text-text-secondary">국내 도매</th>
              <th className="px-4 py-3 text-center font-medium text-text-secondary">항공</th>
              <th className="px-4 py-3 text-center font-medium text-text-secondary">해운</th>
            </tr>
          </thead>
          <tbody>
            {boardData.items.map((item) => (
              <tr key={item.keywordId} className="border-b border-border last:border-0 hover:bg-bg/50">
                <td className="px-4 py-3">
                  <Link
                    to={`/detail/${item.keywordId}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {item.name}
                  </Link>
                  <div className="text-xs text-text-secondary">{item.category}</div>
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="font-semibold">{item.trendScore}점</div>
                  <div className={`text-xs ${item.scoreChangeRate >= 0 ? "text-order-now" : "text-too-late"}`}>
                    {item.scoreChangeRate >= 0 ? "+" : ""}{item.scoreChangeRate}%
                  </div>
                </td>
                {item.supplyOptions.map((opt) => (
                  <td key={opt.supplyType} className="px-4 py-3 text-center">
                    <JudgmentBadge judgment={opt.judgment} />
                    <div className="mt-1 text-xs text-text-secondary">
                      {opt.available ? `${opt.totalDays}일` : "불가"}
                      {opt.marginDays !== undefined && opt.available && (
                        <span className={opt.marginDays >= 0 ? "text-order-now" : "text-too-late"}>
                          {" "}({opt.marginDays >= 0 ? "+" : ""}{opt.marginDays}일)
                        </span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
