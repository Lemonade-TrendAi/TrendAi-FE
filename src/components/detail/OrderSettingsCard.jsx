import { useEffect, useState } from "react";
import Card from "@/components/common/Card";
import packageIcon from "@/assets/icons/package.svg";
import timerIcon from "@/assets/icons/timer.svg";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { MAX_CUSTOM_DAYS, PREP_DAYS, SUPPLY_CHOICES } from "@/hooks/useProductSettings";

// 상세 페이지 오른쪽 카드: 이 상품의 발주 조건(공급 방식, 판매 준비 기간)을 바로 고른다.
// 고른 값은 이 상품에만 저장되고, 관심상품 카드의 선택과 같은 값이다.
// 왼쪽 상품 카드(KeywordHeader)와 같은 줄에 놓이고, 높이는 옆 카드에 맞춰 늘어난다.
//  - 공급 방식: 드롭다운. "직접 입력"을 고르면 그 아래 빈칸에 걸리는 일수만 쓴다 (칸 오른쪽에 "일"만 붙는다).
const selectClass =
  "mt-1 h-10 w-full cursor-pointer rounded-lg border border-border bg-surface px-3 text-sm font-bold text-ink-1";
const toDays = (raw) => Math.min(MAX_CUSTOM_DAYS, Math.max(0, Math.floor(Number(raw)) || 0));

// 오른쪽에 "일"이 붙은 숫자 입력칸 (쓰는 대로 저장)
function DaysInput({ value, onCommit, ariaLabel }) {
  const toText = (n) => (n > 0 ? String(n) : "");
  const [text, setText] = useState(toText(value));
  // 밖에서 값이 바뀌면(다른 상품으로 이동 등) 칸 글자도 맞춘다. 내가 쓰는 중인 값과 같으면 그대로 둔다
  useEffect(() => {
    setText((prev) => (toDays(prev) === value ? prev : toText(value)));
  }, [value]);

  return (
    <span className="relative mt-2 block">
      <input
        type="number"
        min={0}
        max={MAX_CUSTOM_DAYS}
        inputMode="numeric"
        value={text}
        aria-label={ariaLabel}
        onChange={(e) => {
          setText(e.target.value);
          onCommit(toDays(e.target.value));
        }}
        className="h-10 w-full rounded-lg border border-border bg-surface pr-9 pl-3 text-sm font-bold text-ink-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-ink-4">일</span>
    </span>
  );
}

export default function OrderSettingsCard({ settings, onChange, airBanned = false, airBannedMessage, className = "" }) {
  return (
    <Card className={`flex flex-col justify-between gap-5 p-[23px] ${className}`}>
      <div>
        <p className="text-xs leading-[1.5] text-ink-5">발주 조건</p>
        <div className="mt-4 flex flex-col gap-4">
          <label className="flex items-start gap-3">
            <img src={packageIcon} alt="" className="mt-0.5 size-[18px] shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs leading-[1.5] text-ink-5">공급 방식</span>
              <select value={settings.supplyType} onChange={(e) => onChange({ supplyType: e.target.value })} className={selectClass}>
                {SUPPLY_CHOICES.map((type) => {
                  const o = SUPPLY_OPTIONS.find((x) => x.type === type);
                  return (
                    <option key={type} value={type} disabled={airBanned && type === "AIR"}>
                      {o.label} ({o.days}일){airBanned && type === "AIR" ? " · 선택 불가" : ""}
                    </option>
                  );
                })}
                <option value="CUSTOM">직접 입력</option>
              </select>
              {settings.supplyType === "CUSTOM" && (
                <DaysInput value={settings.customDays} onCommit={(n) => onChange({ customDays: n })} ariaLabel="직접 입력 걸리는 일수" />
              )}
              {airBanned && <span className="mt-1.5 block text-xs leading-[1.5] text-danger">{airBannedMessage}</span>}
            </span>
          </label>
          <label className="flex items-start gap-3">
            <img src={timerIcon} alt="" className="mt-0.5 size-[18px] shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-xs leading-[1.5] text-ink-5">판매 준비 기간</span>
              <select value={settings.prepDays} onChange={(e) => onChange({ prepDays: Number(e.target.value) })} className={selectClass}>
                {PREP_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}일
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>
      </div>
    </Card>
  );
}
