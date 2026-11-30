import { useState } from "react";
import radioOn from "@/assets/icons/radio-on.svg";
import radioDot from "@/assets/icons/radio-dot.svg";
import radioOff from "@/assets/icons/radio-off.svg";
import Button from "@/components/common/Button";
import Modal from "@/components/common/Modal";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";

const toDays = (value) => Math.max(0, Math.floor(Number(value) || 0));

function RadioIcon({ checked }) {
  if (!checked) return <img src={radioOff} alt="" className="size-4 shrink-0" />;
  return (
    <span className="relative size-4 shrink-0">
      <img src={radioOn} alt="" className="absolute inset-0 size-4" />
      <img src={radioDot} alt="" className="absolute top-1 left-1 size-2" />
    </span>
  );
}

function SettingsForm({ onClose }) {
  const { settings, save } = useOrderSettings();
  const [supplyType, setSupplyType] = useState(settings.supplyType);
  const [customDays, setCustomDays] = useState(String(settings.customDays));
  const [prepDays, setPrepDays] = useState(String(settings.prepDays));

  const handleSave = () => {
    save({ supplyType, customDays: toDays(customDays), prepDays: toDays(prepDays) });
    onClose();
  };

  return (
    <>
      <h3 className="mt-6 text-sm leading-[21px] font-bold text-ink-2">공급 방식</h3>
      <div role="radiogroup" aria-label="공급 방식" className="mt-[11px] flex flex-col gap-2.5">
        {SUPPLY_OPTIONS.map((option) => {
          const checked = supplyType === option.type;
          const isCustom = option.type === "CUSTOM";
          return (
            <label
              key={option.type}
              className={`flex h-10 cursor-pointer items-center gap-3 rounded-lg border pr-3.5 pl-[13px] text-sm leading-[21px] ${
                checked ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface text-ink-2"
              }`}
            >
              <input
                type="radio"
                name="supplyType"
                className="sr-only"
                checked={checked}
                onChange={() => setSupplyType(option.type)}
              />
              <RadioIcon checked={checked} />
              <span>{isCustom ? option.label : `${option.label} (${option.days}일)`}</span>
              {isCustom && (
                <>
                  <input
                    type="number"
                    min="0"
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                    onFocus={() => setSupplyType("CUSTOM")}
                    aria-label="직접 입력 일수"
                    className="ml-auto h-7 w-[72px] rounded border border-border bg-input-bg px-[11px] text-[13px] leading-5 text-ink-1 outline-none"
                  />
                  <span className="-ml-1 text-ink-5">일</span>
                </>
              )}
            </label>
          );
        })}
      </div>

      <h3 className="mt-6 text-sm leading-[21px] font-bold text-ink-2">판매 준비 기간</h3>
      <div className="mt-[11px] flex h-11 items-center rounded-lg border border-border bg-surface pr-[17px] pl-[13px]">
        <input
          type="number"
          min="0"
          value={prepDays}
          onChange={(e) => setPrepDays(e.target.value)}
          aria-label="판매 준비 기간"
          className="min-w-0 flex-1 bg-transparent text-[15px] leading-[23px] text-ink-1 outline-none"
        />
        <span className="text-[13px] leading-5 text-ink-5">일</span>
      </div>

      <Button onClick={handleSave} className="mt-[30px] w-full">
        저장
      </Button>
    </>
  );
}

// 발주 설정 모달: 공급 방식 + 판매 준비 기간. 사이드바/헤더 어디서든 열 수 있다.
export default function OrderSettingsModal() {
  const { isModalOpen, closeModal } = useOrderSettings();
  return (
    <Modal
      open={isModalOpen}
      onClose={closeModal}
      title="발주 설정"
      description="상품을 판매하기까지 필요한 시간을 설정해 주세요."
    >
      <SettingsForm onClose={closeModal} />
    </Modal>
  );
}
