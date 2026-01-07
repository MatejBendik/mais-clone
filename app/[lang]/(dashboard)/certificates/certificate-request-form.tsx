"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createCertificateRequestSchema, type CreateCertificateRequestInput } from "@/lib/validators/certificates";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  createCertificateRequest,
  previewCertificate,
  generateCertificatePDF,
} from "./actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

interface CertificateRequestFormProps {
  type: "study_confirmation" | "accommodation_contract";
}

export function CertificateRequestForm({ type }: CertificateRequestFormProps) {
  const [isPending, startTransition] = useTransition();
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<CreateCertificateRequestInput>({
    resolver: zodResolver(createCertificateRequestSchema),
    defaultValues: {
      type,
      language: "en",
      academic_year: "2024-2025",
      purpose: "",
    },
  });

  const language = watch("language");

  const onPreview = async (data: CreateCertificateRequestInput) => {
    startTransition(async () => {
      // First create draft request
      const result = await createCertificateRequest(data);

      if (!result.success || !result.data) {
        toast.error(result.error || "Failed to create request");
        return;
      }

      setCurrentRequestId(result.data.id);

      // Then preview
      const previewResult = await previewCertificate(result.data.id);

      if (!previewResult.success || !previewResult.html) {
        toast.error("Failed to generate preview");
        return;
      }

      setPreviewHtml(previewResult.html);
      setPreviewOpen(true);
    });
  };

  const onGenerate = async () => {
    if (!currentRequestId) return;

    startTransition(async () => {
      const result = await generateCertificatePDF(currentRequestId);

      if (!result.success) {
        toast.error(result.error || "Failed to generate PDF");
        return;
      }

      toast.success("Certificate generated successfully!");
      setPreviewOpen(false);
      reset();
      setCurrentRequestId(null);
      setPreviewHtml(null);
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit(onPreview)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="language">Language</Label>
            <Select
              value={language}
              onValueChange={(value) => setValue("language", value as "en" | "sk")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="sk">Slovak</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="academic_year">Academic Year</Label>
            <Select
              value={watch("academic_year")}
              onValueChange={(value) => setValue("academic_year", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2024-2025">2024/2025</SelectItem>
                <SelectItem value="2023-2024">2023/2024</SelectItem>
                <SelectItem value="2022-2023">2022/2023</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="purpose">Purpose</Label>
          <Textarea
            id="purpose"
            placeholder="e.g., Bank loan application, Visa application, etc."
            {...register("purpose")}
            rows={3}
          />
          {errors.purpose && (
            <p className="text-sm text-red-600">{errors.purpose.message}</p>
          )}
        </div>

        <div className="flex gap-2">
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Preview
          </Button>
        </div>
      </form>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Certificate Preview</DialogTitle>
            <DialogDescription>
              Review your certificate before generating the PDF
            </DialogDescription>
          </DialogHeader>

          {previewHtml && (
            <div className="flex-1 border rounded-lg overflow-hidden bg-white min-h-[500px]">
              <iframe
                srcDoc={previewHtml}
                className="w-full h-full min-h-[500px]"
                title="Certificate Preview"
                sandbox="allow-same-origin"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setPreviewOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={onGenerate} disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Generate PDF
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
