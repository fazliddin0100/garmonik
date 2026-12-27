import "./kassa.css";
import { BranchNameProvider } from "@/components/kassa/branch-name";
import { activeBranchName } from "@/lib/kassa/active-branch";
import { ReceiptPaperProvider } from "@/components/kassa/receipt/receipt-paper";
import { activeReceiptAddress, activeReceiptPaperWidth } from "@/lib/kassa/receipt-paper";

export default async function KassaRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
