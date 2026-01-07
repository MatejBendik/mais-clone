"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Save, Send, AlertCircle } from "lucide-react";
import {
  createOrUpdateApplication,
  saveEvaluationAnswers,
  submitApplication,
} from "../actions";

type Criterion = {
  id: string;
  code: string;
  label: string;
  type: "boolean" | "number" | "enum";
  weight: number;
  max_points: number;
  order_index: number;
};

type Evaluation = {
  criterion_id: string;
  answer_boolean: boolean | null;
  answer_number: number | null;
  answer_text: string | null;
  points_awarded: number;
};

type Props = {
  academicYear: string;
  academicYears: Array<{ id: string; label: string }>;
  application: any;
  criteria: Criterion[];
  evaluations: Evaluation[];
};

// Create dynamic schema based on criteria
function createFormSchema(criteria: Criterion[]) {
  const shape: any = {};
  criteria.forEach((criterion) => {
    if (criterion.type === "boolean") {
      shape[criterion.id] = z.boolean();
    } else if (criterion.type === "number") {
      if (criterion.code === "GPA") {
        shape[criterion.id] = z.number().min(1.0).max(4.0);
      } else if (criterion.code === "DISTANCE_KM") {
        shape[criterion.id] = z.number().min(0).max(500);
      } else {
        shape[criterion.id] = z.number();
      }
    } else if (criterion.type === "enum") {
      shape[criterion.id] = z.string();
    }
  });
  return z.object(shape);
}

export function ApplicationForm({ academicYear, academicYears, application, criteria, evaluations }: Props) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [applicationId, setApplicationId] = useState(application?.id);
  const [totalPoints, setTotalPoints] = useState<number>(
    typeof application?.total_points === 'number' ? application.total_points : 0
  );

  const formSchema = createFormSchema(criteria);
  type FormData = z.infer<typeof formSchema>;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: criteria.reduce((acc, criterion) => {
      const evaluation = evaluations.find((e) => e.criterion_id === criterion.id);
      if (evaluation) {
        if (criterion.type === "boolean") {
          acc[criterion.id] = evaluation.answer_boolean ?? false;
        } else if (criterion.type === "number") {
          acc[criterion.id] = evaluation.answer_number ?? 0;
        } else if (criterion.type === "enum") {
          acc[criterion.id] = evaluation.answer_text || "";
        }
      } else {
        // Set default values for criteria without evaluations
        if (criterion.type === "boolean") {
          acc[criterion.id] = false;
        } else if (criterion.type === "number") {
          acc[criterion.id] = 0;
        } else if (criterion.type === "enum") {
          acc[criterion.id] = "";
        }
      }
      return acc;
    }, {} as any),
  });

  const isReadOnly = application && application.status !== "draft";

  // Watch all form values for live points calculation
  const formValues = watch();

  // Calculate points live
  useEffect(() => {
    let total = 0;
    criteria.forEach((criterion) => {
      const value = formValues[criterion.id];
      if (value !== undefined && value !== null) {
        if (criterion.type === "boolean") {
          total += value ? criterion.max_points : 0;
        } else if (criterion.type === "number" && typeof value === "number") {
          if (criterion.code === "GPA") {
            total += Math.round((value / 4.0) * criterion.max_points);
          } else if (criterion.code === "DISTANCE_KM") {
            const distance = Math.min(value, 100);
            total += Math.round(criterion.max_points * (1 - distance / 100));
          } else {
            total += Math.round(value * criterion.weight);
          }
        } else if (criterion.type === "enum" && typeof value === "string") {
          if (criterion.code === "SOCIAL_NEED") {
            const needMap: Record<string, number> = {
              none: 0,
              low: Math.round(criterion.max_points * 0.25),
              medium: Math.round(criterion.max_points * 0.625),
              high: criterion.max_points,
            };
            total += needMap[value] || 0;
          }
        }
      }
    });
    // Ensure total is never NaN
    setTotalPoints(isNaN(total) ? 0 : total);
  }, [formValues, criteria]);

  async function ensureApplication() {
    if (applicationId) return applicationId;

    const result = await createOrUpdateApplication(academicYear);
    if (result.ok && result.applicationId) {
      setApplicationId(result.applicationId);
      return result.applicationId;
    }
    throw new Error(result.message || "Failed to create application");
  }

  async function onSaveDraft(data: FormData) {
    setIsSaving(true);
    try {
      const appId = await ensureApplication();

      const answers = criteria.map((criterion) => {
        const value = data[criterion.id];
        return {
          criterion_id: criterion.id,
          answer_boolean: criterion.type === "boolean" ? value as boolean : undefined,
          answer_number: criterion.type === "number" ? value as number : undefined,
          answer_text: criterion.type === "enum" ? value as string : undefined,
        };
      });

      const result = await saveEvaluationAnswers(appId, answers);
      if (result.ok) {
        toast.success("Draft saved successfully");
        router.refresh();
      } else {
        toast.error(result.message || "Failed to save draft");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save draft");
    } finally {
      setIsSaving(false);
    }
  }

  async function onSubmit(data: FormData) {
    console.log("Submit triggered with data:", data);
    console.log("Form errors:", errors);
    
    setIsSubmitting(true);
    try {
      // First save the answers
      const appId = await ensureApplication();

      const answers = criteria.map((criterion) => {
        const value = data[criterion.id];
        return {
          criterion_id: criterion.id,
          answer_boolean: criterion.type === "boolean" ? value as boolean : undefined,
          answer_number: criterion.type === "number" ? value as number : undefined,
          answer_text: criterion.type === "enum" ? value as string : undefined,
        };
      });

      const saveResult = await saveEvaluationAnswers(appId, answers);
      if (!saveResult.ok) {
        toast.error(saveResult.message || "Failed to save answers");
        return;
      }

      // Then submit
      const submitResult = await submitApplication(appId);
      if (submitResult.ok) {
        toast.success("Application submitted successfully!");
        router.push(`/accommodation?year=${academicYear}`);
      } else {
        toast.error(submitResult.message || "Failed to submit application");
      }
    } catch (error) {
      console.error("Submit error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to submit application");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={`Accommodation Application - ${academicYear}`}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Accommodation", href: "/accommodation" },
          { label: "Apply" },
        ]}
        actions={
          <Select value={academicYear} onValueChange={(value) => router.push(`/accommodation/apply?year=${value}`)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {academicYears.map((year) => (
                <SelectItem key={year.id} value={year.id}>
                  {year.label.replace("Academic Year ", "")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {isReadOnly && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            This application has been submitted and cannot be edited. If you need to make changes,
            please contact the accommodation office.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Status and Points Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Application Status</CardTitle>
                <CardDescription>
                  Current total points: <span className="font-bold text-2xl text-primary">{totalPoints.toString()}</span>
                </CardDescription>
              </div>
              {application && (
                <Badge variant={application.status === "draft" ? "outline" : "secondary"}>
                  {application.status}
                </Badge>
              )}
            </div>
          </CardHeader>
        </Card>

        {/* Form Validation Errors */}
        {Object.keys(errors).length > 0 && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Please fix the following errors:</strong>
              <ul className="list-disc list-inside mt-2">
                {Object.entries(errors).map(([field, error]) => {
                  const criterion = criteria.find(c => c.id === field);
                  return (
                    <li key={field}>
                      {criterion?.label || field}: {error?.message || "Invalid value"}
                    </li>
                  );
                })}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Criteria Cards */}
        {criteria.map((criterion) => (
          <Card key={criterion.id} className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{criterion.label}</span>
                <Badge variant="outline">Max: {criterion.max_points} points</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {criterion.type === "boolean" && (
                <div className="flex items-center space-x-4">
                  <Label htmlFor={criterion.id} className="text-base">
                    {criterion.label}
                  </Label>
                  <RadioGroup
                    disabled={isReadOnly}
                    defaultValue={String(formValues[criterion.id] || "false")}
                    onValueChange={(value) => setValue(criterion.id, value === "true")}
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="true" id={`${criterion.id}-yes`} />
                      <Label htmlFor={`${criterion.id}-yes`}>Yes</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="false" id={`${criterion.id}-no`} />
                      <Label htmlFor={`${criterion.id}-no`}>No</Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {criterion.type === "number" && (
                <div className="space-y-2">
                  <Label htmlFor={criterion.id}>{criterion.label}</Label>
                  <Input
                    id={criterion.id}
                    type="number"
                    step={criterion.code === "GPA" ? "0.01" : "1"}
                    disabled={isReadOnly}
                    {...register(criterion.id, { valueAsNumber: true })}
                    placeholder={
                      criterion.code === "GPA"
                        ? "Enter GPA (1.0 - 4.0)"
                        : criterion.code === "DISTANCE_KM"
                        ? "Enter distance in km"
                        : "Enter value"
                    }
                  />
                  {errors[criterion.id] && (
                    <p className="text-sm text-destructive">{errors[criterion.id]?.message}</p>
                  )}
                </div>
              )}

              {criterion.type === "enum" && criterion.code === "SOCIAL_NEED" && (
                <div className="space-y-2">
                  <Label htmlFor={criterion.id}>{criterion.label}</Label>
                  <Select
                    disabled={isReadOnly}
                    defaultValue={String(formValues[criterion.id] || "")}
                    onValueChange={(value) => setValue(criterion.id, value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors[criterion.id] && (
                    <p className="text-sm text-destructive">{errors[criterion.id]?.message}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {/* Action Buttons */}
        {!isReadOnly && (
          <div className="flex gap-4 justify-end">
            <Button type="button" variant="outline" asChild>
              <Link href="/accommodation">Cancel</Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleSubmit(onSaveDraft)}
              disabled={isSaving || isSubmitting}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Draft
                </>
              )}
            </Button>
            <Button type="submit" disabled={isSaving || isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Submit Application
                </>
              )}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
