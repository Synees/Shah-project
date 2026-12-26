import { requireAdmin } from "@/lib/auth-guards";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { PageTransition } from "@/components/customer/page-transition";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireAdmin();
  } catch {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2B211A] flex flex-col font-sans">
      <AdminNav />
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <PageTransition>{children}</PageTransition>
      </div>
    </div>
  );
}