"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { registerForTerm, unregisterFromTerm } from "./actions";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type Term = {
  id: string;
  is_open: boolean;
  capacity: number;
  registration_count: number;
  user_registered: boolean;
};

export function TermActions({ term }: { term: Term }) {
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    setIsLoading(true);
    try {
      const result = await registerForTerm(term.id);
      if (result.ok) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Failed to register");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnregister = async () => {
    setIsLoading(true);
    try {
      const result = await unregisterFromTerm(term.id);
      if (result.ok) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Failed to unregister");
    } finally {
      setIsLoading(false);
    }
  };

  // Already registered - show unregister button if term is open
  if (term.user_registered) {
    if (!term.is_open) {
      return (
        <Button variant="outline" size="sm" disabled>
          Registered
        </Button>
      );
    }
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleUnregister}
        disabled={isLoading}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          "Unregister"
        )}
      </Button>
    );
  }

  // Not registered - show register button
  const isFull = term.registration_count >= term.capacity;
  const canRegister = term.is_open && !isFull;

  return (
    <Button
      size="sm"
      onClick={handleRegister}
      disabled={!canRegister || isLoading}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        "Register"
      )}
    </Button>
  );
}
