import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Sign in", alternates: { canonical: "/login" } };

export default function Page() {
  return <AuthForm mode="login" />;
}
