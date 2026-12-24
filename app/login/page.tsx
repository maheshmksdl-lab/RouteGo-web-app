import type { Metadata } from "next";
import { LoginView } from "@/components/auth/login-view";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { from, signedOut } = await searchParams;
  return <LoginView from={typeof from === "string" ? from : ""} signedOut={signedOut === "1"} />;
}
