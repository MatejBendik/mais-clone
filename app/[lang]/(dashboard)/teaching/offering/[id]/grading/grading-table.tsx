"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { upsertGrade } from "./actions";
import { toast } from "sonner";
import { debounce } from "@/lib/utils";

type Component = {
  id: string;
  name: string;
  weight_pct: number;
  max_points: number;
};

type Enrollment = {
  student_id: string;
  profiles: {
    full_name: string;
    email: string;
  };
};

type Grade = {
  component_id: string;
  student_id: string;
  points_earned: number;
};

type FinalGrade = {
  student_id: string;
  total_points: number;
  letter: string;
};

export function GradingTable({
  components,
  enrollments,
  grades,
  finalGrades,
}: {
  components: Component[];
  enrollments: Enrollment[];
  grades: Grade[];
  finalGrades: FinalGrade[];
}) {
  const [localGrades, setLocalGrades] = useState<Record<string, number>>(
    grades.reduce(
      (acc, g) => ({
        ...acc,
        [`${g.component_id}-${g.student_id}`]: g.points_earned,
      }),
      {}
    )
  );

  const [saving, setSaving] = useState<Set<string>>(new Set());

  const handleGradeChange = debounce(
    async (componentId: string, studentId: string, value: string) => {
      const points = parseFloat(value);
      if (isNaN(points) || points < 0) return;

      const key = `${componentId}-${studentId}`;
      setSaving((prev) => new Set(prev).add(key));

      const result = await upsertGrade({
        component_id: componentId,
        student_id: studentId,
        points_earned: points,
      });

      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });

      if (result.ok) {
        setLocalGrades((prev) => ({ ...prev, [key]: points }));
        toast.success("Grade saved");
      } else {
        toast.error(result.message);
      }
    },
    800
  );

  const getGrade = (componentId: string, studentId: string) => {
    const key = `${componentId}-${studentId}`;
    return localGrades[key] ?? "";
  };

  const getFinalGrade = (studentId: string) => {
    return finalGrades.find((fg) => fg.student_id === studentId);
  };

  const isSaving = (componentId: string, studentId: string) => {
    return saving.has(`${componentId}-${studentId}`);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Grades</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-3 font-medium sticky left-0 bg-background">
                  Student
                </th>
                {components.map((comp) => (
                  <th key={comp.id} className="text-center p-3 font-medium min-w-[120px]">
                    <div className="space-y-1">
                      <div>{comp.name}</div>
                      <div className="text-xs text-muted-foreground font-normal">
                        {comp.weight_pct}% • Max {comp.max_points}
                      </div>
                    </div>
                  </th>
                ))}
                <th className="text-center p-3 font-medium min-w-[100px]">
                  Final
                </th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((enr) => {
                const finalGrade = getFinalGrade(enr.student_id);
                return (
                  <tr key={enr.student_id} className="border-b hover:bg-muted/50">
                    <td className="p-3 sticky left-0 bg-background">
                      <div className="space-y-0.5">
                        <div className="font-medium">{enr.profiles.full_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {enr.profiles.email}
                        </div>
                      </div>
                    </td>
                    {components.map((comp) => {
                      const saving = isSaving(comp.id, enr.student_id);
                      return (
                        <td key={comp.id} className="p-3">
                          <Input
                            type="number"
                            min="0"
                            max={comp.max_points}
                            step="0.01"
                            defaultValue={getGrade(comp.id, enr.student_id)}
                            onChange={(e) =>
                              handleGradeChange(comp.id, enr.student_id, e.target.value)
                            }
                            className={`text-center ${saving ? "border-blue-500" : ""}`}
                            placeholder="0"
                          />
                        </td>
                      );
                    })}
                    <td className="p-3 text-center">
                      {finalGrade ? (
                        <div className="space-y-1">
                          <Badge
                            variant={
                              ["A", "B"].includes(finalGrade.letter)
                                ? "default"
                                : finalGrade.letter === "FX"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {finalGrade.letter}
                          </Badge>
                          <div className="text-xs text-muted-foreground">
                            {finalGrade.total_points.toFixed(1)}%
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">No grade</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
