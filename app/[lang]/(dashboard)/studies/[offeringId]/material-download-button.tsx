"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { getSignedDownloadUrl } from "./actions";
import { toast } from "sonner";

interface MaterialDownloadButtonProps {
  materialId: string;
  storagePath: string;
  title: string;
}

export function MaterialDownloadButton({
  materialId,
  storagePath,
  title,
}: MaterialDownloadButtonProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  async function handleDownload() {
    setIsDownloading(true);
    try {
      const signedUrl = await getSignedDownloadUrl(materialId, storagePath);
      
      // Open in new tab to trigger download
      window.open(signedUrl, "_blank");
      toast.success("Download started");
    } catch (error) {
      console.error("Download error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to download file");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleDownload}
      disabled={isDownloading}
    >
      <Download className="h-4 w-4 mr-2" />
      {isDownloading ? "Downloading..." : "Download"}
    </Button>
  );
}
