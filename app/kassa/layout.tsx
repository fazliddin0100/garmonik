import "./kassa.css";
import { BranchNameProvider } from "@/components/kassa/branch-name";
import { activeBranchName } from "@/lib/kassa/active-branch";

export default async function KassaRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const branchName = await activeBranchName();
  return (
    <BranchNameProvider name={branchName}>
      <div className="kassa-root h-dvh overflow-hidden">{children}</div>
    </BranchNameProvider>
  );
}
