import { StorefrontShell } from "@/components/customer/storefront-shell";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StorefrontShell>{children}</StorefrontShell>;
}
