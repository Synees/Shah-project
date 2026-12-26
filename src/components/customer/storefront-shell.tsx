import { CustomerNavbar } from "@/components/customer/navbar";
import { CustomerFooter } from "@/components/customer/footer";
import { ScrollToTop } from "@/components/customer/scroll-to-top";
import { PageTransition } from "@/components/customer/page-transition";

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#2B211A]">
      <ScrollToTop />
      <CustomerNavbar />
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <CustomerFooter />
    </div>
  );
}
