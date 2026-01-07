"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { mockPayPayment } from "../actions";
import { toast } from "sonner";
import { Loader2, CheckCircle } from "lucide-react";

export function PayButton({ paymentId }: { paymentId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const router = useRouter();

  const handlePay = async () => {
    setIsLoading(true);
    try {
      const result = await mockPayPayment(paymentId);
      
      if (result.ok) {
        setIsPaid(true);
        toast.success(result.message);
        // Refresh the page data from server to show updated status
        router.refresh();
      } else {
        toast.error(result.message);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Payment error:", error);
      toast.error("Failed to process payment");
      setIsLoading(false);
    }
  };

  // Show green "Payment Sent" after successful payment
  if (isPaid) {
    return (
      <div className="flex items-center justify-center gap-2 text-green-600 text-sm font-medium">
        <CheckCircle className="h-4 w-4" />
        Payment Sent
      </div>
    );
  }

  return (
    <Button
      onClick={handlePay}
      disabled={isLoading}
      size="sm"
      className="w-full"
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        "Pay Now"
      )}
    </Button>
  );
}
