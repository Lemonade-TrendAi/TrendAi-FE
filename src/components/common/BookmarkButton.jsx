// 후보 보드 저장 아이콘 버튼 (책갈피). saved면 검게 채워진다. 위치는 className으로 정한다.
export default function BookmarkButton({ saved, name, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `${name} 후보 보드에서 빼기` : `${name} 후보 보드에 저장`}
      className={`flex size-10 cursor-pointer items-center justify-center text-ink-1 transition hover:scale-110 ${className}`}
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
    </button>
  );
}
