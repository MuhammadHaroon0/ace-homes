// app/(auth)/signup/page.tsx
import { Suspense } from "react";
import SignupClient from "./SignupClient";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading signup form...</div>}>
      <SignupClient />
    </Suspense>
  );
}
