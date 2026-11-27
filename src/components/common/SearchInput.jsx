import searchIcon from "@/assets/icons/search.svg";
import arrowIcon from "@/assets/icons/arrow-right.svg";

// 둥근 검색창 + 오른쪽 초록 화살표 버튼
export default function SearchInput({ value, onChange, onSubmit, placeholder, className = "" }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
      className={`flex h-[52px] items-center gap-3 rounded-[28px] border border-border bg-white pr-[5px] pl-[19px] ${className}`}
    >
      <img src={searchIcon} alt="" className="size-5 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="검색어"
        className="min-w-0 flex-1 bg-transparent text-sm leading-[21px] text-ink-1 outline-none placeholder:text-ink-6"
      />
      <button
        type="submit"
        aria-label="검색 실행"
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[20px] bg-primary"
      >
        <img src={arrowIcon} alt="" className="size-5" />
      </button>
    </form>
  );
}
