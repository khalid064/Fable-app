"use client";

import FableErrorReport from "./components/fable-error-report";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="bn">
      <body>
        <FableErrorReport error={error} global />
      </body>
    </html>
  );
}
