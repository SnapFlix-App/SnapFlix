import { notFound } from "next/navigation";
import { requireAdminUser } from "@/lib/adminAuth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminUser();
  if (!admin) {
    notFound();
  }
  return <>{children}</>;
}
