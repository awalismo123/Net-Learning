import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to continue your networking journey on Net-Learning.",
};

export default function LoginPage() {
  return <AuthScreen mode="login" />;
}
