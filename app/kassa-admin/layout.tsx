import "../kassa/kassa.css";
import { redirect } from "next/navigation";
import { BranchNameProvider } from "@/components/kassa/branch-name";
import { getSession } from "@/lib/kassa/auth";
import { activeBranchName } from "@/lib/kassa/active-branch";
import { ReceiptPaperProvider } from "@/components/kassa/receipt/receipt-paper";
import { activeReceiptAddress, activeReceiptPaperWidth } from "@/lib/kassa/receipt-paper";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/kassa/login");
  if (session.role !== "ADMIN") redirect("/kassa");

  const [branchName, paperWidth, address] = await Promise.all([
    activeBranchName(),
    activeReceiptPaperWidth(),
    activeReceiptAddress(),
  ]);
  return (
    <BranchNameProvider name={branchName} address={address}>
      <ReceiptPaperProvider width={paperWidth}>
        <div className="kassa-root h-dvh overflow-hidden">{children}</div>
      </ReceiptPaperProvider>
    </BranchNameProvider>
  );
}
