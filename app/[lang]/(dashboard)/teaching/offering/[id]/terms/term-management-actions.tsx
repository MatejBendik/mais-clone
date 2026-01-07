"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Trash2, Power, PowerOff } from "lucide-react";
import { updateTerm, deleteTerm } from "./actions";
import { toast } from "sonner";

type Term = {
  id: string;
  is_open: boolean;
};

export function TermManagementActions({ term }: { term: Term }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleOpen = async () => {
    setIsLoading(true);
    const result = await updateTerm({
      id: term.id,
      is_open: !term.is_open,
    });
    
    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setIsLoading(false);
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this term?")) {
      return;
    }
    
    setIsLoading(true);
    const result = await deleteTerm(term.id);
    
    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setIsLoading(false);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" disabled={isLoading}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleToggleOpen}>
          {term.is_open ? (
            <>
              <PowerOff className="mr-2 h-4 w-4" />
              Close Registration
            </>
          ) : (
            <>
              <Power className="mr-2 h-4 w-4" />
              Open Registration
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleDelete} className="text-destructive">
          <Trash2 className="mr-2 h-4 w-4" />
          Delete Term
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
