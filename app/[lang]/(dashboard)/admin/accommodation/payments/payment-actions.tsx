"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MoreHorizontal, CheckCircle, XCircle } from "lucide-react";
import { updatePaymentStatus, reconcilePayment } from "../actions";

interface PaymentActionsProps {
  payment: any;
}

export function PaymentActions({ payment }: PaymentActionsProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const canMarkAsPaid = payment.status === "posted";
  const canReconcile = payment.status === "paid";
  const canRefund = payment.status === "paid" || payment.status === "reconciled";

  async function handleUpdateStatus(status: "paid" | "refunded") {
    setIsLoading(true);
    try {
      const result = await updatePaymentStatus(payment.id, status);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleReconcile() {
    setIsLoading(true);
    try {
      const result = await reconcilePayment(payment.id);
      if (result.ok) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" disabled={isLoading}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canMarkAsPaid && (
          <DropdownMenuItem
            onClick={() => handleUpdateStatus("paid")}
            className="text-green-600"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Mark as Paid
          </DropdownMenuItem>
        )}
        {canReconcile && (
          <DropdownMenuItem onClick={handleReconcile} className="text-green-600">
            <CheckCircle className="mr-2 h-4 w-4" />
            Reconcile Payment
          </DropdownMenuItem>
        )}
        {canRefund && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handleUpdateStatus("refunded")}
              className="text-destructive"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Refund Payment
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
