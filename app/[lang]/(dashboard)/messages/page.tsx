import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/page-header";
import { MessagesInbox } from "./messages-inbox";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/config";

export default async function MessagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: Locale }>;
  searchParams: Promise<{ search?: string; filter?: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang);
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const searchParamsData = await searchParams;
  const search = searchParamsData.search || "";
  const filter = searchParamsData.filter || "";

  // Build query for messages where user is sender or recipient
  // We'll fetch all messages and filter in-memory since complex OR with joins is tricky
  const { data: allMessages, error: messagesError } = await supabase
    .from("messages")
    .select(
      `
      id,
      sender_id,
      subject,
      body_md,
      has_attachments,
      created_at,
      message_recipients(recipient_id, read_at, archived)
    `
    )
    .order("created_at", { ascending: false });

  if (messagesError) {
    console.error("Error fetching messages:", messagesError);
  }

  // Get unique sender IDs to fetch profiles
  const senderIds = [...new Set((allMessages || []).map((m: any) => m.sender_id))];
  
  // Fetch sender profiles
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", senderIds);

  // Create a map of profiles by ID
  const profileMap = new Map(
    (profiles || []).map((p: any) => [p.id, p])
  );

  // Attach sender profiles to messages
  const messagesWithProfiles = (allMessages || []).map((m: any) => ({
    ...m,
    sender: profileMap.get(m.sender_id) || null,
  }));

  // Filter to messages where user is sender or recipient
  const userMessages = messagesWithProfiles.filter(
    (m: any) =>
      m.sender_id === user.id ||
      m.message_recipients.some((r: any) => r.recipient_id === user.id)
  );

  // Apply filters
  let filteredMessages = userMessages;

  if (filter === "unread") {
    filteredMessages = filteredMessages.filter((m: any) =>
      m.message_recipients.some(
        (r: any) => r.recipient_id === user.id && !r.read_at
      )
    );
  } else if (filter === "attachments") {
    filteredMessages = filteredMessages.filter((m: any) => m.has_attachments);
  }

  // Exclude archived messages (only for recipients, not senders)
  filteredMessages = filteredMessages.filter((m: any) => {
    // If user is the sender, show all their sent messages
    if (m.sender_id === user.id) {
      return true;
    }
    // If user is a recipient, check if not archived
    const userRecipient = m.message_recipients.find(
      (r: any) => r.recipient_id === user.id
    );
    return userRecipient && !userRecipient.archived;
  });

  // Apply search filter on subject or sender name
  if (search) {
    const searchLower = search.toLowerCase();
    filteredMessages = filteredMessages.filter(
      (m: any) =>
        m.subject.toLowerCase().includes(searchLower) ||
        m.sender?.full_name?.toLowerCase().includes(searchLower) ||
        m.sender?.email?.toLowerCase().includes(searchLower)
    );
  }

  // Transform data for display
  const processedMessages = filteredMessages.map((m: any) => {
    const recipientRecord = m.message_recipients.find(
      (r: any) => r.recipient_id === user.id
    );
    return {
      id: m.id,
      subject: m.subject,
      sender_name: m.sender?.full_name || "Unknown",
      sender_email: m.sender?.email || "",
      has_attachments: m.has_attachments,
      created_at: m.created_at,
      is_read: !!recipientRecord?.read_at,
      is_archived: recipientRecord?.archived || false,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.messages.title}
        breadcrumbs={[{ label: dict.common.home, href: `/${lang}` }, { label: dict.messages.title }]}
      />
      <MessagesInbox
        messages={processedMessages}
        currentUserId={user.id}
        initialSearch={search}
        initialFilter={filter}
      />
    </div>
  );
}
