import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a free Net-Learning account and start the visual networking curriculum.",
};

export default function SignupPage() {
  return <AuthScreen mode="signup" />;
}
