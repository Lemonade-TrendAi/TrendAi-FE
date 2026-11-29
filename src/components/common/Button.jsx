// 기본 버튼 (초록 꽉 찬 버튼). 예: 새 트렌드 검색, 저장
export default function Button({ icon, align = "center", className = "", children, ...props }) {
  const justify = align === "start" ? "justify-start" : "justify-center";
  return (
    <button
      type="button"
      className={`flex h-11 cursor-pointer items-center rounded-lg bg-primary text-sm font-bold text-white transition-colors hover:brightness-90 ${justify} ${className}`}
      {...props}
    >
      {icon && <img src={icon} alt="" className="size-[18px]" />}
      {children}
    </button>
  );
}
