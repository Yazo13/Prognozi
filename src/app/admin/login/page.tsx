import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "შესვლა", robots: { index: false } };

export default async function Page() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="login">
      <LoginForm />
    </div>
  );
}
