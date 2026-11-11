import "../kassa/kassa.css";
import { redirect } from "next/navigation";
import { BranchNameProvider } from "@/components/kassa/branch-name";
import { getSession } from "@/lib/kassa/auth";
import { activeBranchName } from "@/lib/kassa/active-branch";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/kassa/login");
  if (session.role !== "ADMIN") redirect("/kassa");

  const branchName = await activeBranchName();
  return (
    <BranchNameProvider name={branchName}>
      <div className="kassa-root h-dvh overflow-hidden">{children}</div>
    </BranchNameProvider>
  );
}
