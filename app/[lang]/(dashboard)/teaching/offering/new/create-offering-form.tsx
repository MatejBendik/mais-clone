"use client";

/**
 * Create Offering Form Component
 * Reference: https://react-hook-form.com/get-started
 */

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { courseOfferingSchema, type CourseOfferingFormData } from "@/lib/validators/week7";
import { createOffering } from "../../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

interface Course {
  id: string;
  code: string;
  name: string;
}

interface Program {
  id: string;
  code: string;
  name: string;
}

interface CreateOfferingFormProps {
  courses: Course[];
  programs: Program[];
}

export function CreateOfferingForm({ courses, programs }: CreateOfferingFormProps) {
  const [isPending, startTransition] = useTransition();
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CourseOfferingFormData>({
    resolver: zodResolver(courseOfferingSchema) as any,
    defaultValues: {
      is_open: true,
    },
  });

  const isOpen = watch("is_open");

  const onSubmit = async (data: CourseOfferingFormData) => {
    const formData = new FormData();
    formData.append("course_id", data.course_id);
    formData.append("program_id", data.program_id);
    formData.append("term", data.term);
    formData.append("academic_year", data.academic_year);
    if (data.capacity) formData.append("capacity", data.capacity.toString());
    formData.append("is_open", data.is_open.toString());

    startTransition(async () => {
      const result = await createOffering(formData);

      if (result?.error) {
        toast.error("Error", {
          description: result.error,
        });
      }
      // Success redirect handled by server action
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Offering Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="course_id">Course *</Label>
            <Select
              onValueChange={(value) => setValue("course_id", value)}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.code} - {course.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.course_id && (
              <p className="text-sm text-destructive">{errors.course_id.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="program_id">Program *</Label>
            <Select
              onValueChange={(value) => setValue("program_id", value)}
              disabled={isPending}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a program" />
              </SelectTrigger>
              <SelectContent>
                {programs.map((program) => (
                  <SelectItem key={program.id} value={program.id}>
                    {program.code} - {program.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.program_id && (
              <p className="text-sm text-destructive">{errors.program_id.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="term">Term *</Label>
              <Select
                onValueChange={(value) => setValue("term", value as any)}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select term" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Fall">Fall</SelectItem>
                  <SelectItem value="Spring">Spring</SelectItem>
                  <SelectItem value="Summer">Summer</SelectItem>
                </SelectContent>
              </Select>
              {errors.term && (
                <p className="text-sm text-destructive">{errors.term.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="academic_year">Academic Year *</Label>
              <Input
                id="academic_year"
                placeholder="e.g., 2024-2025"
                {...register("academic_year")}
                disabled={isPending}
              />
              {errors.academic_year && (
                <p className="text-sm text-destructive">{errors.academic_year.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="capacity">Capacity (optional)</Label>
            <Input
              id="capacity"
              type="number"
              min="1"
              placeholder="Leave empty for unlimited"
              {...register("capacity", { valueAsNumber: true })}
              disabled={isPending}
            />
            {errors.capacity && (
              <p className="text-sm text-destructive">{errors.capacity.message}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="is_open"
              checked={isOpen}
              onCheckedChange={(checked) => setValue("is_open", checked)}
              disabled={isPending}
            />
            <Label htmlFor="is_open">Open for enrollment</Label>
          </div>

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Offering"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
