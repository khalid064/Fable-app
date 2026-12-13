"use client";

import FableErrorReport from "./components/fable-error-report";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <FableErrorReport error={error} reset={reset} />;
}
