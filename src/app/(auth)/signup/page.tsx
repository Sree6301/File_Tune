import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Create your account", alternates: { canonical: "/signup" } };

export default function Page() {
  return <AuthForm mode="signup" />;
}
