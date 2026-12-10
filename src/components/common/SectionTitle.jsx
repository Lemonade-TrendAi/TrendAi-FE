// 카드 제목(16px 굵게) + 보조 설명(13px 회색)
export default function SectionTitle({ title, description, className = "", titleClassName = "text-base leading-6" }) {
  return (
    <div className={className}>
      <h2 className={`${titleClassName} font-bold text-ink-1`}>{title}</h2>
      {description && <p className="mt-[5px] text-[13px] leading-[1.5] text-ink-5">{description}</p>}
    </div>
  );
}
