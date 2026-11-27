import { useParams } from "react-router-dom";

// 3. 상세 분석 페이지 — 트렌드 지수, 채널별 신호, 타임라인, 판단 근거 (Figma 디자인 받은 뒤 구현)
export default function DetailPage() {
  const { id } = useParams();
  return <main className="p-8 text-xl font-bold">상세 분석 페이지 (id: {id})</main>;
}
