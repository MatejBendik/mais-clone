"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterBar } from "@/components/FilterBar";
import { DataList } from "@/components/data/data-list";
import { Mail, MailOpen, Paperclip, Send } from "lucide-react";
import { MessageViewDialog } from "./message-view-dialog";
import { ComposeDialog } from "./compose-dialog";

interface Message {
  id: string;
  subject: string;
  sender_name: string;
  sender_email: string;
  has_attachments: boolean;
  created_at: string;
  is_read: boolean;
  is_archived: boolean;
}

interface MessagesInboxProps {
  messages: Message[];
  currentUserId: string;
  initialSearch: string;
  initialFilter: string;
}

export function MessagesInbox({
  messages,
  currentUserId,
  initialSearch,
  initialFilter,
}: MessagesInboxProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [filter, setFilter] = useState(initialFilter);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null
  );
  const [composeOpen, setComposeOpen] = useState(false);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("search", value);
    } else {
      params.delete("search");
    }
    startTransition(() => {
      router.push(`/messages?${params.toString()}`);
    });
  };

  const handleFilterChange = (value: string) => {
    setFilter(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value !== "all") {
      params.set("filter", value);
    } else {
      params.delete("filter");
    }
    startTransition(() => {
      router.push(`/messages?${params.toString()}`);
    });
  };

  const handleReset = () => {
    setSearchTerm("");
    setFilter("all");
    startTransition(() => {
      router.push("/messages");
    });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 1) {
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setComposeOpen(true)}>
          <Send className="h-4 w-4 mr-2" />
          Compose
        </Button>
      </div>

      <FilterBar
        searchPlaceholder="Search by subject or sender..."
        searchValue={searchTerm}
        onSearchChange={handleSearchChange}
        filters={
          <Select value={filter} onValueChange={handleFilterChange}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Messages</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="attachments">With Attachments</SelectItem>
            </SelectContent>
          </Select>
        }
        onReset={handleReset}
      />

      {/* Desktop Table */}
      <Card className="hidden md:block">
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>From</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead className="w-12"></TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {messages.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    <p className="text-muted-foreground">No messages found</p>
                  </TableCell>
                </TableRow>
              ) : (
                messages.map((message) => (
                  <TableRow
                    key={message.id}
                    className="cursor-pointer hover:bg-accent/50"
                    onClick={() => setSelectedMessageId(message.id)}
                  >
                    <TableCell>
                      {message.is_read ? (
                        <MailOpen className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <Mail className="h-5 w-5 text-primary" />
                      )}
                    </TableCell>
                    <TableCell
                      className={message.is_read ? "" : "font-semibold"}
                    >
                      {message.sender_name}
                    </TableCell>
                    <TableCell
                      className={message.is_read ? "" : "font-semibold"}
                    >
                      {message.subject}
                    </TableCell>
                    <TableCell>
                      {message.has_attachments && (
                        <Paperclip className="h-4 w-4 text-muted-foreground" />
                      )}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatDate(message.created_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Mobile List */}
      <div className="md:hidden">
        {messages.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <p className="text-center text-muted-foreground">
                No messages found
              </p>
            </CardContent>
          </Card>
        ) : (
          <DataList
            items={messages.map((message) => ({
              id: message.id,
              content: (
                <div
                  className="space-y-2 cursor-pointer"
                  onClick={() => setSelectedMessageId(message.id)}
                >
                  <div className="flex items-start gap-2">
                    {message.is_read ? (
                      <MailOpen className="h-5 w-5 text-muted-foreground mt-1" />
                    ) : (
                      <Mail className="h-5 w-5 text-primary mt-1" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={message.is_read ? "" : "font-semibold"}
                        >
                          {message.sender_name}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          {message.has_attachments && (
                            <Paperclip className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className="text-sm text-muted-foreground">
                            {formatDate(message.created_at)}
                          </span>
                        </div>
                      </div>
                      <p
                        className={`text-sm ${message.is_read ? "" : "font-semibold"}`}
                      >
                        {message.subject}
                      </p>
                    </div>
                  </div>
                </div>
              ),
            }))}
          />
        )}
      </div>

      {selectedMessageId && (
        <MessageViewDialog
          messageId={selectedMessageId}
          currentUserId={currentUserId}
          open={!!selectedMessageId}
          onOpenChange={(open: boolean) => {
            if (!open) setSelectedMessageId(null);
          }}
        />
      )}

      <ComposeDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        currentUserId={currentUserId}
      />
    </div>
  );
}
