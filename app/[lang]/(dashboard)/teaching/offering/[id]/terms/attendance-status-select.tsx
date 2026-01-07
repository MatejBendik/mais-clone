"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateRegistrationStatus } from "./actions";
import { toast } from "sonner";

export function AttendanceStatusSelect({
  registrationId,
  currentStatus,
}: {
  registrationId: string;
  currentStatus: string;
}) {
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusChange = async (newStatus: string) => {
    setIsUpdating(true);
    const result = await updateRegistrationStatus(registrationId, newStatus);
    
    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    
    setIsUpdating(false);
  };

  const getVariant = (status: string) => {
    if (status === "attended") return "default";
    if (status === "no_show") return "destructive";
    return "outline";
  };

  return (
    <Select
      value={currentStatus}
      onValueChange={handleStatusChange}
      disabled={isUpdating}
    >
      <SelectTrigger className={`w-[140px] ${getVariant(currentStatus)}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="registered">Registered</SelectItem>
        <SelectItem value="attended">Attended</SelectItem>
        <SelectItem value="no_show">No Show</SelectItem>
        <SelectItem value="cancelled">Cancelled</SelectItem>
      </SelectContent>
    </Select>
  );
}
