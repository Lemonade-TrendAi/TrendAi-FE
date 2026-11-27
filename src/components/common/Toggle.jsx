// ON/OFF 스위치 (36×20). OFF는 회색 #ccc, ON은 초록.
export default function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-[10px] transition-colors ${
        checked ? "bg-primary" : "bg-ink-7"
      }`}
    >
      <span
        className={`absolute top-[3px] left-[3px] size-3.5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-4" : ""
        }`}
      />
    </button>
  );
}
