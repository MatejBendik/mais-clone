"use client";

import { Button } from "@/components/ui/button";
import { approveRequest } from "./actions";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";

export function ApproveRequestButton({ requestId }: { requestId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleApprove = async () => {
    setIsLoading(true);
    const result = await approveRequest(requestId);

    if (result.ok) {
      toast.success(result.message || "Request approved");
      router.refresh();
    } else {
      toast.error(result.message || "Failed to approve request");
    }

    setIsLoading(false);
  };

  return (
    <Button onClick={handleApprove} disabled={isLoading}>
      <Check className="mr-2 h-4 w-4" />
      {isLoading ? "Approving..." : "Approve"}
    </Button>
  );
}
