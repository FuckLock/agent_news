"use client";

import { WorkbenchErrorState } from "@/components/workbench/workbench-error-state";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <WorkbenchErrorState active="briefing" error={error} reset={reset} />;
}
