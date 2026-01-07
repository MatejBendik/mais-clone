"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { updateThesisMetadata } from "./actions";
import { toast } from "sonner";

type ThesisMetadata = {
  id: string;
  abstract: string | null;
  keywords: string[] | null;
  primary_lang: string | null;
  secondary_lang: string | null;
};

export function EditMetadataForm({ thesis, dict }: { thesis: ThesisMetadata; dict: any }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [abstract, setAbstract] = useState(thesis.abstract || "");
  const [keywords, setKeywords] = useState<string[]>(thesis.keywords || []);
  const [keywordInput, setKeywordInput] = useState("");
  const [primaryLang, setPrimaryLang] = useState(thesis.primary_lang || "");
  const [secondaryLang, setSecondaryLang] = useState(thesis.secondary_lang || "");

  const addKeyword = () => {
    const trimmed = keywordInput.trim();
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setKeywordInput("");
    }
  };

  const removeKeyword = (keyword: string) => {
    setKeywords(keywords.filter((k) => k !== keyword));
  };

  const handleKeywordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addKeyword();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await updateThesisMetadata({
        thesisId: thesis.id,
        abstract: abstract.trim() || null,
        keywords: keywords.length > 0 ? keywords : null,
        primary_lang: primaryLang.trim() || null,
        secondary_lang: secondaryLang.trim() || null,
      });

      if (result.success) {
        toast.success(dict.thesis.metadataUpdated);
        router.refresh();
      } else {
        toast.error(result.error || dict.thesis.failedToUpdate);
      }
    } catch (error) {
      console.error("Error updating metadata:", error);
      toast.error("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.thesis.thesisMetadata}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="abstract">{dict.thesis.abstract}</Label>
            <Textarea
              id="abstract"
              placeholder={dict.thesis.enterAbstract}
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              rows={6}
              maxLength={2000}
            />
            <p className="text-sm text-muted-foreground">
              {abstract.length}/2000 {dict.thesis.characters}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="keywords">{dict.thesis.keywords}</Label>
            <div className="flex gap-2">
              <Input
                id="keywords"
                placeholder={dict.thesis.addKeyword}
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={handleKeywordKeyDown}
              />
              <Button type="button" onClick={addKeyword} variant="outline">
                {dict.thesis.add}
              </Button>
            </div>
            {keywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {keywords.map((keyword) => (
                  <Badge key={keyword} variant="secondary">
                    {keyword}
                    <button
                      type="button"
                      onClick={() => removeKeyword(keyword)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              {dict.thesis.pressEnterToAdd}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="primary_lang">{dict.thesis.primaryLanguage}</Label>
              <Input
                id="primary_lang"
                placeholder="e.g., English, Slovak"
                value={primaryLang}
                onChange={(e) => setPrimaryLang(e.target.value)}
                maxLength={50}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="secondary_lang">{dict.thesis.secondaryLanguage}</Label>
              <Input
                id="secondary_lang"
                placeholder="e.g., English, Slovak"
                value={secondaryLang}
                onChange={(e) => setSecondaryLang(e.target.value)}
                maxLength={50}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? dict.thesis.saving : dict.thesis.saveChanges}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
