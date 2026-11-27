import { Component } from "react";
import { useLocation } from "react-router-dom";
import ErrorStateCard from "@/components/ErrorStateCard";

// 화면을 그리다 에러가 나면 앱 전체가 하얗게 멈추는 대신 crash 카드를 보여준다.
// resetKey(현재 주소)가 바뀌면 오류 상태를 풀어서, "메인 홈으로" 버튼으로 이동하면 정상 화면이 다시 보인다.
export class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("화면 오류:", error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) this.setState({ hasError: false });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const card = <ErrorStateCard variant="crash" />;
    // fullScreen: 사이드바까지 없는 최상위에서는 화면 전체 가운데에 보여준다
    return this.props.fullScreen ? <div className="flex min-h-screen bg-bg font-sans text-ink-1">{card}</div> : card;
  }
}

// 라우터 안에서 현재 주소를 resetKey로 넘겨 주는 버전. 쓸 때는 이것을 쓴다.
export default function RouteErrorBoundary({ children, fullScreen = false }) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname} fullScreen={fullScreen}>
      {children}
    </ErrorBoundary>
  );
}
