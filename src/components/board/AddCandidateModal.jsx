import { useEffect, useState } from "react";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import Modal from "@/components/common/Modal";
import { MAX_CANDIDATES } from "@/utils/boardRules";

// 후보 상품 추가 모달: 겨울 시즌 키워드를 카테고리별로 보여주고, 최대 10개까지 고르게 한다.
// 열릴 때마다 현재 후보(currentIds)로 시작하고, "선택 상품 저장"을 눌러야 반영된다.
function Picker({ currentIds, onSave, onClose }) {
  const [keywords, setKeywords] = useState(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(currentIds);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    loadSupportedKeywords()
      .then((list) => alive && setKeywords(list))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // 카테고리별로 묶는다 (처음 나온 순서 유지)
  const groups = [];
  for (const k of keywords ?? []) {
    let group = groups.find((g) => g.category === k.category);
    if (!group) groups.push((group = { category: k.category, items: [] }));
    group.items.push(k);
  }

  const full = selected.length >= MAX_CANDIDATES;

  const toggle = (id) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
      setNotice("");
    } else if (full) {
      setNotice(`후보는 최대 ${MAX_CANDIDATES}개까지만 선택할 수 있어요.`);
    } else {
      setSelected([...selected, id]);
      setNotice("");
    }
  };

  return (
    <>
      <div className="px-8 pt-[26px]">
        <div className="flex items-start justify-between">
          <h2 className="text-2xl leading-[37px] font-bold text-bd-ink">후보 상품 추가</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-mt-0.5 flex size-9 cursor-pointer items-center justify-center rounded-lg bg-bd-field text-2xl leading-none text-bd-faint"
          >
            ×
          </button>
        </div>
        <p className="mt-0.5 text-[13px] leading-5 text-bd-faint">
          겨울 시즌 키워드 {keywords?.length ?? 0}개 중, 비교할 상품을 최대 {MAX_CANDIDATES}개까지 선택하세요.
        </p>

        <div className="mt-[22px] flex h-[46px] items-center gap-3 rounded-lg bg-bd-ok-bg px-4 whitespace-nowrap">
          <span className="text-[13px] leading-5 font-medium text-bd-brand">선택한 상품</span>
          <span className="ml-1 text-base leading-[25px] font-bold text-bd-brand">{selected.length}</span>
          <span className="-ml-2 text-[13px] leading-5 text-bd-brand">/ {MAX_CANDIDATES}</span>
          <span className={`ml-auto text-xs leading-[19px] ${notice ? "font-bold text-bd-late" : "text-bd-ok"}`}>
            {notice || "선택을 해제하면 다른 상품을 추가할 수 있어요."}
          </span>
        </div>
      </div>

      <div className="mx-8 mt-6 h-[516px] max-h-[50vh] overflow-y-auto pr-3">
        {!keywords && !failed && <p className="text-sm text-bd-faint">키워드 목록을 불러오는 중이에요…</p>}
        {failed && <p className="text-sm text-bd-faint">키워드 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
        {groups.map(({ category, items }) => (
          <section key={category} className="mb-5">
            <h3 className="flex items-baseline gap-2">
              <span className="text-sm leading-[22px] font-bold text-bd-text">{category}</span>
              <span className="text-xs leading-[19px] text-bd-faint">{items.length}개</span>
            </h3>
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ keywordId, name }) => {
                const checked = selected.includes(keywordId);
                const disabled = full && !checked;
                return (
                  <button
                    key={keywordId}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-disabled={disabled}
                    onClick={() => toggle(keywordId)}
                    className={`flex h-10 items-center gap-2.5 rounded-[7px] border border-bd-line bg-surface px-[11px] text-left ${
                      disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                    }`}
                  >
                    <span
                      className={`flex size-4 shrink-0 items-center justify-center rounded border text-[13px] leading-none font-bold text-white ${
                        checked ? "border-bd-brand bg-bd-brand" : "border-bd-check bg-surface"
                      }`}
                    >
                      {checked && "✓"}
                    </span>
                    <span className="truncate text-xs leading-[19px] font-medium text-bd-text">{name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bd-rule px-8 pt-5 pb-6">
        <p className="text-xs leading-[19px] text-bd-faint">분석 지원 겨울 시즌 상품만 추가할 수 있습니다.</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-[42px] w-[100px] cursor-pointer rounded-lg border border-bd-line-strong bg-surface text-[13px] leading-5 font-medium text-bd-sub"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => onSave(selected)}
            className="h-[42px] w-[148px] cursor-pointer rounded-lg bg-bd-brand text-[13px] leading-5 font-bold text-white"
          >
            선택 상품 저장
          </button>
        </div>
      </div>
    </>
  );
}

export default function AddCandidateModal({ open, currentIds, onSave, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="후보 상품 추가"
      bare
      boxClassName="w-[900px] max-w-full overflow-hidden rounded-2xl bg-surface shadow-[0px_12px_40px_rgba(10,20,41,0.15)]"
    >
      {/* 닫혔다 다시 열리면 새로 시작하도록 Modal이 open일 때만 이 안쪽을 그린다 */}
      <Picker currentIds={currentIds} onSave={onSave} onClose={onClose} />
    </Modal>
  );
}
