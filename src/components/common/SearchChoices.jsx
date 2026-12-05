// 검색어에 맞는 상품이 여러 개일 때 보여주는 선택 목록. 누르면 그 상품의 상세 분석으로 간다.
export default function SearchChoices({ choices, onPick, className = "" }) {
  if (!choices?.length) return null;
  return (
    <div className={className}>
      <p className="text-sm text-ink-5">비슷한 상품이 여러 개 있어요. 어떤 상품인가요?</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2.5">
        {choices.map((p) => (
          <button
            key={p.keywordId}
            type="button"
            onClick={() => onPick(p)}
            className="cursor-pointer rounded-full bg-[#1c1c1e] px-5 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-black"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
