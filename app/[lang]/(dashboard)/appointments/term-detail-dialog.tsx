"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, User, Users, Loader2 } from "lucide-react";
import { registerForTerm, unregisterFromTerm } from "./actions";
import { toast } from "sonner";

type Term = {
  id: string;
  type: string;
  starts_at: string;
  duration_min: number;
  room: string;
  capacity: number;
  is_open: boolean;
  course_code: string;
  course_name: string;
  teacher_name: string;
  registration_count: number;
  user_registered: boolean;
  registration_id?: string;
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadge(term: Term, dict: any) {
  if (term.user_registered) {
    return <Badge variant="default">{dict.appointments.registered}</Badge>;
  }
  if (!term.is_open) {
    return <Badge variant="secondary">{dict.appointments.closed}</Badge>;
  }
  if (term.registration_count >= term.capacity) {
    return <Badge variant="destructive">{dict.appointments.full}</Badge>;
  }
  return <Badge variant="outline">{dict.appointments.available}</Badge>;
}

export function TermDetailDialog({ term, dict }: { term: Term; dict: any }) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    setIsLoading(true);
    try {
      const result = await registerForTerm(term.id);
      if (result.ok) {
        toast.success(result.message || dict.appointments.registerSuccess);
        setOpen(false);
      } else {
        toast.error(result.message || dict.appointments.registerFailed);
      }
    } catch (error) {
      toast.error(dict.appointments.registerFailed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnregister = async () => {
    setIsLoading(true);
    try {
      const result = await unregisterFromTerm(term.id);
      if (result.ok) {
        toast.success(result.message || dict.appointments.unregisterSuccess);
        setOpen(false);
      } else {
        toast.error(result.message || dict.appointments.unregisterFailed);
      }
    } catch (error) {
      toast.error(dict.appointments.unregisterFailed);
    } finally {
      setIsLoading(false);
    }
  };

  const isFull = term.registration_count >= term.capacity;
  const canRegister = term.is_open && !isFull && !term.user_registered;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {dict.common.view}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {term.course_code} — {term.type}
          </DialogTitle>
          <DialogDescription>{term.course_name}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-1 text-sm text-muted-foreground">{dict.appointments.date}</p>
              <p className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4" />
                {formatDate(term.starts_at)}
              </p>
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">{dict.appointments.time}</p>
              <p className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4" />
                {formatTime(term.starts_at)}
              </p>
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">{dict.appointments.duration}</p>
              <p className="text-sm">{term.duration_min} {dict.appointments.minutes}</p>
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">{dict.appointments.location}</p>
              <p className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4" />
                {term.room}
              </p>
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">{dict.appointments.teacher}</p>
              <p className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4" />
                {term.teacher_name}
              </p>
            </div>
            <div>
              <p className="mb-1 text-sm text-muted-foreground">{dict.appointments.capacity}</p>
              <p className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4" />
                {term.registration_count}/{term.capacity}
              </p>
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm text-muted-foreground">{dict.common.status}</p>
            {getStatusBadge(term, dict)}
          </div>
        </div>
        <DialogFooter>
          {term.user_registered ? (
            <Button
              variant="destructive"
              onClick={handleUnregister}
              disabled={isLoading || !term.is_open}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {dict.appointments.unregister}...
                </>
              ) : (
                dict.appointments.unregister
              )}
            </Button>
          ) : isFull ? (
            <Button disabled>{dict.appointments.full} — {dict.appointments.register}</Button>
          ) : !term.is_open ? (
            <Button disabled>{dict.appointments.closed}</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {dict.common.cancel}
              </Button>
              <Button onClick={handleRegister} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {dict.appointments.register}...
                  </>
                ) : (
                  dict.appointments.register
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
