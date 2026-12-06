import Link from "next/link";
import { CouponForm } from "@/features/admin/components/coupon-form";
import { AdminTitle, Card } from "@/features/admin/ui";

export const metadata = { title: "Novo cupom" };

export default function NovoCupom() {
  return (
    <>
      <Link href="/admin/cupons" className="text-sm text-muted hover:text-foreground">
        ← Cupons
      </Link>
      <AdminTitle title="Novo cupom" />
      <Card>
        <CouponForm
          coupon={{ code: "", type: "percent", value: "", minSubtotal: "", validFrom: "", validUntil: "", usageLimit: "", active: true }}
        />
      </Card>
    </>
  );
}
