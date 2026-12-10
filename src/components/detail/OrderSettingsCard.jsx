import { useEffect, useRef, useState } from "react";
import Card from "@/components/common/Card";
import packageIcon from "@/assets/icons/package.svg";
import timerIcon from "@/assets/icons/timer.svg";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { MAX_CUSTOM_DAYS, SUPPLY_CHOICES } from "@/hooks/useProductSettings";

// 상세 페이지 오른쪽 카드: 이 상품의 발주 조건(공급 방식, 판매 준비 기간)을 바로 고른다.
// 고른 값은 이 상품에만 저장되고, 관심상품 카드의 선택과 같은 값이다.
// 왼쪽 상품 카드(KeywordHeader)와 같은 줄에 놓이고, 높이는 옆 카드에 맞춰 늘어난다.
//  - 공급 방식: 드롭다운. "직접 입력"을 고르면 그 아래 빈칸에 걸리는 일수만 쓴다 (칸 오른쪽에 "일"만 붙는다).
const MAX_PREP_DAYS = 30;

// 오른쪽에 "일"이 붙은 숫자 입력칸 (쓰는 대로 저장)
function DaysInput({ value, max = MAX_CUSTOM_DAYS, commitOn = "change", blankWhenZero = true, className = "mt-2", onCommit, ariaLabel }) {
  const clamp = (raw) => Math.min(max, Math.max(0, Math.floor(Number(raw)) || 0));
  const toText = (n) => (blankWhenZero && !(n > 0) ? "" : String(n));
  const [text, setText] = useState(toText(value));
  // 밖에서 값이 바뀌면(다른 상품으로 이동 등) 칸 글자도 맞춘다. 내가 쓰는 중인 값과 같으면 그대로 둔다
  useEffect(() => {
    setText((prev) => (clamp(prev) === value ? prev : toText(value)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className={`relative block ${className}`}>
      <input
        type="number"
        min={0}
        max={max}
        inputMode="numeric"
        value={text}
        aria-label={ariaLabel}
        onChange={(e) => {
          setText(e.target.value);
          if (commitOn === "change") onCommit(clamp(e.target.value));
        }}
        onBlur={(e) => {
          // 칸을 벗어나면 범위(0~max)에 맞춰 정리한다. commitOn이 blur면 이때 저장한다
          const n = clamp(e.target.value);
          if (commitOn === "blur") onCommit(n);
          setText(toText(n));
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="h-10 w-full rounded-lg border border-border bg-surface pr-9 pl-3 text-sm font-bold text-ink-1 transition-colors outline-none hover:border-ink-6 focus:border-ink-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-ink-4">일</span>
    </span>
  );
}

// 직접 만든 드롭다운 (브라우저 기본 목록은 모양을 못 바꿔서). 열면 둥근 카드 모양 목록이 떠 있고,
// 고른 항목엔 체크 표시, 마우스·키보드(↑↓ Enter Esc)로 고를 수 있다. 항목이 많으면 목록 안에서 스크롤된다.
// options: [{ value, label, hint?, disabled?, note? }]  /  triggerText: 닫혀 있을 때 칸에 보여 줄 글자
function Dropdown({ value, options, onChange, triggerText, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const selectedIndex = options.findIndex((o) => o.value === value);

  // 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const close = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  // 열릴 때 고른 항목이 보이도록 목록을 맞춘다
  useEffect(() => {
    if (open) listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open]);

  const choose = (i) => {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange(o.value);
    setOpen(false);
  };
  const move = (dir) => {
    let i = active < 0 ? selectedIndex : active;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setActive(i);
    listRef.current?.children[i]?.scrollIntoView({ block: "nearest" });
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActive(selectedIndex);
      } else move(e.key === "ArrowDown" ? 1 : -1);
    } else if (e.key === "Enter" || e.key === " ") {
      if (open && active >= 0) {
        e.preventDefault();
        choose(active);
      }
    } else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative mt-1">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          setActive(selectedIndex);
        }}
        onKeyDown={onKeyDown}
        className={`flex h-10 w-full cursor-pointer items-center justify-between rounded-lg border bg-surface px-3 text-left text-sm font-bold text-ink-1 transition-colors ${
          open ? "border-ink-1" : "border-border hover:border-ink-6"
        }`}
      >
        <span className="truncate">{triggerText}</span>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 text-ink-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          <path d="M3 5.2 7 9l4-3.8" />
        </svg>
      </button>
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute top-[calc(100%+6px)] right-0 left-0 z-30 max-h-60 overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.14)]"
        >
          {options.map((o, i) => {
            const selected = i === selectedIndex;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={selected}
                aria-disabled={o.disabled || undefined}
                onClick={() => choose(i)}
                onMouseEnter={() => !o.disabled && setActive(i)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  o.disabled
                    ? "cursor-not-allowed text-ink-6"
                    : `cursor-pointer ${active === i ? "bg-tag" : ""} ${selected ? "font-bold text-ink-1" : "text-ink-2"}`
                }`}
              >
                <span className="min-w-0 flex-1 truncate">
                  {o.label}
                  {o.note && <span className="ml-1.5 text-xs font-normal text-ink-5">{o.note}</span>}
                </span>
                {o.hint && <span className="shrink-0 text-xs font-normal text-ink-5">{o.hint}</span>}
                <span className="flex size-4 shrink-0 items-center justify-center text-ink-1">
                  {selected && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2.8 7.4 5.7 10.2 11.2 4" />
                    </svg>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function OrderSettingsCard({ settings, onChange, airBanned = false, airBannedMessage, className = "" }) {
  return (
    <Card className={`z-20 flex flex-col justify-between gap-5 rounded-3xl! p-7 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ${className}`}>
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-ink-5">ORDER SETTINGS</p>
        <h2 className="mt-1 text-xl leading-7 font-bold text-ink-1">발주 조건</h2>
        <div className="mt-5 flex flex-col gap-5">
          <div className="flex items-start gap-3">
            <img src={packageIcon} alt="" className="mt-0.5 size-[18px] shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="block text-xs leading-[1.5] text-ink-5">공급 방식</span>
              <Dropdown
                ariaLabel="공급 방식"
                value={settings.supplyType}
                onChange={(type) => onChange({ supplyType: type })}
                triggerText={
                  settings.supplyType === "CUSTOM"
                    ? `직접 입력${settings.customDays > 0 ? ` (${settings.customDays}일)` : ""}`
                    : (() => {
                        const o = SUPPLY_OPTIONS.find((x) => x.type === settings.supplyType);
                        return o ? `${o.label} (${o.days}일)` : "";
                      })()
                }
                options={[
                  ...SUPPLY_CHOICES.map((type) => {
                    const o = SUPPLY_OPTIONS.find((x) => x.type === type);
                    const banned = airBanned && type === "AIR";
                    return { value: type, label: o.label, hint: `${o.days}일`, disabled: banned, note: banned ? "선택 불가" : undefined };
                  }),
                  { value: "CUSTOM", label: "직접 입력", hint: settings.customDays > 0 ? `${settings.customDays}일` : undefined },
                ]}
              />
              {settings.supplyType === "CUSTOM" && (
                <DaysInput value={settings.customDays} onCommit={(n) => onChange({ customDays: n })} ariaLabel="직접 입력 걸리는 일수" />
              )}
              {settings.supplyType === "CUSTOM" && <span className="mt-1.5 block text-xs leading-[1.5] text-ink-5">이 상품의 배송 기간으로 자동 저장돼요</span>}
              {airBanned && <span className="mt-1.5 block text-xs leading-[1.5] text-danger">{airBannedMessage}</span>}
            </div>
          </div>
          <div className="flex items-start gap-3">
            <img src={timerIcon} alt="" className="mt-0.5 size-[18px] shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="block text-xs leading-[1.5] text-ink-5">판매 준비 기간</span>
              {/* 0~30일을 빈칸에 직접 쓴다. 서버를 다시 부르는 값이라 쓰는 중에는 저장하지 않고, 칸을 벗어나거나 Enter를 칠 때 저장한다 */}
              <DaysInput
                ariaLabel="판매 준비 기간 (일)"
                value={settings.prepDays}
                max={MAX_PREP_DAYS}
                commitOn="blur"
                blankWhenZero={false}
                className="mt-1"
                onCommit={(n) => onChange({ prepDays: n })}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
