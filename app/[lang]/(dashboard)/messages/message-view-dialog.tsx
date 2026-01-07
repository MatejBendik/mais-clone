"use client";

import { useEffect, useState, useTransition } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { markMessageRead, getAttachmentSignedUrl } from "./actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Calendar, Paperclip, Download, FileText, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

interface MessageViewDialogProps {
  messageId: string;
  currentUserId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MessageViewDialog({
  messageId,
  currentUserId,
  open,
  onOpenChange,
}: MessageViewDialogProps) {
  const [message, setMessage] = useState<any>(null);
  const [recipients, setRecipients] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [attachmentUrls, setAttachmentUrls] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const isImageFile = (filename: string) => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
    return imageExtensions.some(ext => filename.toLowerCase().endsWith(ext));
  };

  useEffect(() => {
    if (!open || !messageId) return;

    const fetchMessage = async () => {
      setLoading(true);
      const supabase = createBrowserClient();

      // Fetch message
      const { data: messageData, error: messageError } = await supabase
        .from("messages")
        .select(
          `
          id,
          sender_id,
          subject,
          body_md,
          has_attachments,
          created_at
        `
        )
        .eq("id", messageId)
        .single();

      if (messageError) {
        toast.error("Failed to load message");
        setLoading(false);
        return;
      }

      const msgData = messageData as any;

      // Fetch sender profile separately
      const { data: senderProfile } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("id", msgData.sender_id)
        .single();

      setMessage({
        ...msgData,
        sender: senderProfile,
      });

      // Fetch recipients
      const { data: recipientsData } = await supabase
        .from("message_recipients")
        .select("recipient_id, read_at")
        .eq("message_id", messageId);

      // Fetch recipient profiles separately
      const recipientIds = (recipientsData || []).map((r: any) => r.recipient_id);
      const { data: recipientProfiles } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", recipientIds);

      // Map profiles to recipients
      const profileMap = new Map(
        (recipientProfiles || []).map((p: any) => [p.id, p])
      );

      const recipientsWithProfiles = (recipientsData || []).map((r: any) => ({
        ...r,
        recipient: profileMap.get(r.recipient_id),
      }));

      setRecipients(recipientsWithProfiles);

      // Fetch attachments if any
      if (msgData.has_attachments) {
        // First try to fetch attachments directly
        let { data: attachmentsData, error: attachmentsError } = await supabase
          .from("message_attachments")
          .select("*")
          .eq("message_id", messageId);

        // If direct fetch fails (e.g., RLS for sender), try fetching through a different approach
        // The server action getAttachmentSignedUrl already handles sender access
        if (attachmentsError || !attachmentsData || attachmentsData.length === 0) {
          // For senders, we need to use a workaround - fetch attachment IDs from message
          // and then use the server action to get signed URLs
          const { data: msgWithAttachments } = await supabase
            .from("message_attachments")
            .select("id, filename, size_bytes, mime, file_path")
            .eq("message_id", messageId);
          
          attachmentsData = msgWithAttachments || [];
        }

        const attachmentsList = (attachmentsData || []) as any[];
        setAttachments(attachmentsList);

        // Pre-load signed URLs for image attachments
        if (attachmentsList.length > 0) {
          const urlMap = new Map<string, string>();
          for (const attachment of attachmentsList) {
            if (isImageFile(attachment.filename)) {
              const result = await getAttachmentSignedUrl(attachment.id);
              if (result.success && result.url) {
                urlMap.set(attachment.id, result.url);
              }
            }
          }
          setAttachmentUrls(urlMap);
        }
      }

      setLoading(false);

      // Mark as read if current user is recipient and not read yet
      const isRecipient = recipientsData?.some(
        (r: any) => r.recipient_id === currentUserId && !r.read_at
      );

      if (isRecipient) {
        startTransition(async () => {
          await markMessageRead(messageId);
        });
      }
    };

    fetchMessage();
  }, [messageId, open, currentUserId]);

  const handleDownloadAttachment = async (attachment: any) => {
    try {
      const result = await getAttachmentSignedUrl(attachment.id);
      if (result.success && result.url) {
        window.open(result.url, "_blank");
      } else {
        toast.error(result.error || "Failed to generate download link");
      }
    } catch (error) {
      toast.error("Failed to download attachment");
    }
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Loading Message</DialogTitle>
          </DialogHeader>
          <div className="py-12 text-center text-muted-foreground">
            Loading message...
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!message) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{message.subject}</DialogTitle>
          <DialogDescription asChild>
            <div className="flex flex-col gap-2 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span>
                  From: {message.sender?.full_name || "Unknown"} (
                  {message.sender?.email})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>
                  {new Date(message.created_at).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Recipients */}
          <div>
            <h4 className="text-sm font-semibold mb-2">Recipients:</h4>
            <div className="flex flex-wrap gap-2">
              {recipients.map((r: any) => (
                <Badge key={r.recipient_id} variant="secondary">
                  {r.recipient?.full_name || r.recipient?.email || "Unknown"}
                </Badge>
              ))}
            </div>
          </div>

          {/* Message Body */}
          <div>
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <div className="whitespace-pre-wrap">{message.body_md}</div>
            </div>
          </div>

          {/* Attachments */}
          {attachments.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2">Attachments:</h4>
              <div className="space-y-3">
                {attachments.map((attachment) => {
                  const isImage = isImageFile(attachment.filename);
                  const imageUrl = attachmentUrls.get(attachment.id);

                  return (
                    <div key={attachment.id}>
                      {isImage && imageUrl ? (
                        /* Image attachment with preview */
                        <div className="group relative rounded-lg border overflow-hidden bg-muted/20">
                          <img
                            src={imageUrl}
                            alt={attachment.filename}
                            className="w-full h-auto max-h-96 object-contain"
                          />
                          {/* Overlay with filename and download button */}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 translate-y-full group-hover:translate-y-0 transition-transform">
                            <div className="flex items-center justify-between text-white">
                              <div className="flex items-center gap-2 min-w-0">
                                <ImageIcon className="h-4 w-4 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate">
                                    {attachment.filename}
                                  </p>
                                  <p className="text-xs opacity-80">
                                    {(attachment.size_bytes / 1024 / 1024).toFixed(2)} MB
                                  </p>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="shrink-0 hover:bg-white/20 text-white"
                                onClick={() => handleDownloadAttachment(attachment)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Non-image attachment */
                        <div className="flex items-center justify-between p-3 rounded-lg border">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium">
                                {attachment.filename}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {(attachment.size_bytes / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDownloadAttachment(attachment)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
