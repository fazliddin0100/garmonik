export const ADDON_SERVICE_NAME = "Qo'shimcha xizmat";

export function getInvoiceItemLabel(item: {
  customLabel?: string | null;
  service: { name: string };
}): string {
  return item.customLabel?.trim() || item.service.name;
}

