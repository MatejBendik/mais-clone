"use client";

import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X } from "lucide-react";

export function AppointmentsFilter({
  search,
  type,
  status,
  dict,
}: {
  search?: string;
  type?: string;
  status?: string;
  dict: any;
}) {
  const router = useRouter();

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(window.location.search);
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/appointments?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push("/appointments");
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={dict.appointments.searchPlaceholder}
              defaultValue={search}
              className="pl-9"
              onChange={(e) => {
                const params = new URLSearchParams(window.location.search);
                if (e.target.value) {
                  params.set("search", e.target.value);
                } else {
                  params.delete("search");
                }
                router.push(`/appointments?${params.toString()}`);
              }}
            />
          </div>
          <Select value={type || "all"} onValueChange={(value) => updateFilter("type", value)}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder={dict.common.type} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{dict.appointments.allTypes}</SelectItem>
              <SelectItem value="final">{dict.appointments.finalExam}</SelectItem>
              <SelectItem value="practical">{dict.appointments.practical}</SelectItem>
              <SelectItem value="presentation">{dict.appointments.presentation}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status || "all"} onValueChange={(value) => updateFilter("status", value)}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder={dict.common.status} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{dict.appointments.allTerms}</SelectItem>
              <SelectItem value="registered">{dict.appointments.registered}</SelectItem>
              <SelectItem value="available">{dict.appointments.available}</SelectItem>
            </SelectContent>
          </Select>
          {(search || type !== "all" || status !== "all") && (
            <Button variant="outline" size="icon" onClick={clearFilters}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
