// 흰 카드 틀: 테두리 #e0e0e0, 둥글기 12px, 얇은 그림자. 안쪽 여백은 쓰는 쪽에서 정한다.
export default function Card({ as: Tag = "section", className = "", children, ...props }) {
  return (
    <Tag
      className={`relative rounded-xl border border-border bg-surface drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.06)] ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
