"use client";

import { Suspense } from "react";
import AuthForms from "@/components/sections/Auth/Forms";

export default function AuthResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <AuthForms />
    </Suspense>
  );
}
