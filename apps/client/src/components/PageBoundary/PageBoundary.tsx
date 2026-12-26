import { Component, ReactNode, Suspense } from "react";
import { useLocation } from "react-router-dom";

import Loader from "../Loader";
import ReloadScreen from "../ReloadScreen";

import { texts } from "./texts";

interface FailureBoundaryProps {
  // The page open: another one is tried again
  pathname: string;
  children: ReactNode;
}

interface FailureBoundaryState {
  failed: boolean;
  pathname: string;
}

// Only a class can catch what its children throw
class FailureBoundary extends Component<
  FailureBoundaryProps,
  FailureBoundaryState
> {
  state: FailureBoundaryState = {
    failed: false,
    pathname: this.props.pathname,
  };

  static getDerivedStateFromError(): Partial<FailureBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps(
    { pathname }: FailureBoundaryProps,
    state: FailureBoundaryState,
  ): FailureBoundaryState | null {
    return pathname === state.pathname ? null : { failed: false, pathname };
  }

  render() {
    return this.state.failed ? (
      <ReloadScreen {...texts()} />
    ) : (
      this.props.children
    );
  }
}

// The page open, its script loaded first, or a way to load the app again when
// the script does not come or the page fails. The menu around it stays.
export default function PageBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  return (
    <FailureBoundary pathname={pathname}>
      <Suspense fallback={<Loader />}>{children}</Suspense>
    </FailureBoundary>
  );
}
