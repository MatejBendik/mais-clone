"use client";

/**
 * Enrollment List Component with Filters
 */

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { enrollInOffering, unenrollFromOffering } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookOpen, Check, Users, Loader2, X } from "lucide-react";

interface Offering {
  id: string;
  term: string;
  academic_year: string;
  capacity: number | null;
  is_open: boolean;
  courses: {
    id: string;
    code: string;
    name: string;
    credits: number;
    type: string;
  };
  programs: {
    id: string;
    code: string;
    name: string;
    degree_level: string;
  };
}

interface Enrollment {
  id: string;
  offering_id: string;
}

interface EnrollmentListProps {
  offerings: Offering[];
  userEnrollments: Enrollment[];
  enrollmentCounts: Record<string, number>;
  dict: any;
  lang: string;
}

export function EnrollmentList({
  offerings,
  userEnrollments,
  enrollmentCounts,
  dict,
  lang,
}: EnrollmentListProps) {
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState("");
  const [termFilter, setTermFilter] = useState<string>("all");
  const [yearFilter, setYearFilter] = useState<string>("all");

  const isEnrolled = (offeringId: string) => {
    return userEnrollments.some((e) => e.offering_id === offeringId);
  };

  const getEnrollmentId = (offeringId: string) => {
    return userEnrollments.find((e) => e.offering_id === offeringId)?.id;
  };

  const handleEnroll = (offeringId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("offering_id", offeringId);

      const result = await enrollInOffering(formData);

      if (result.error) {
        toast.error(dict.common.error, {
          description: result.error,
        });
      } else if (result.success) {
        toast.success(dict.common.success, {
          description: dict.enrollment.enrolledSuccess,
        });
      }
    });
  };

  const handleUnenroll = (enrollmentId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("enrollment_id", enrollmentId);

      const result = await unenrollFromOffering(formData);

      if (result.error) {
        toast.error(dict.common.error, {
          description: result.error,
        });
      } else if (result.success) {
        toast.success(dict.common.success, {
          description: dict.enrollment.unenrolledSuccess,
        });
      }
    });
  };

  // Extract unique terms and years
  const terms = Array.from(new Set(offerings.map((o) => o.term)));
  const years = Array.from(new Set(offerings.map((o) => o.academic_year)));

  // Filter offerings
  const filteredOfferings = offerings.filter((offering) => {
    const matchesSearch =
      searchTerm === "" ||
      offering.courses.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      offering.courses.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      offering.programs.code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesTerm = termFilter === "all" || offering.term === termFilter;
    const matchesYear = yearFilter === "all" || offering.academic_year === yearFilter;

    return matchesSearch && matchesTerm && matchesYear;
  });

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.enrollment.filters}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="search">{dict.enrollment.search}</Label>
              <Input
                id="search"
                placeholder={dict.enrollment.searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="term">{dict.enrollment.term}</Label>
              <Select value={termFilter} onValueChange={setTermFilter}>
                <SelectTrigger id="term">
                  <SelectValue placeholder={dict.enrollment.allTerms} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{dict.enrollment.allTerms}</SelectItem>
                  {terms.map((term) => (
                    <SelectItem key={term} value={term}>
                      {term}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">{dict.enrollment.year}</Label>
              <Select value={yearFilter} onValueChange={setYearFilter}>
                <SelectTrigger id="year">
                  <SelectValue placeholder={dict.enrollment.allYears} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{dict.enrollment.allYears}</SelectItem>
                  {years.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {filteredOfferings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">{dict.enrollment.noOfferingsFound}</h3>
            <p className="text-muted-foreground">
              {dict.enrollment.adjustFilters}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredOfferings.map((offering) => {
            const enrolled = isEnrolled(offering.id);
            const enrollmentId = getEnrollmentId(offering.id);
            const enrollmentCount = enrollmentCounts[offering.id] || 0;
            const isFull =
              offering.capacity !== null && enrollmentCount >= offering.capacity;

            return (
              <Card key={offering.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl">
                        {offering.courses.code} - {offering.courses.name}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                        <Badge variant="outline">{offering.programs.code}</Badge>
                        <span>•</span>
                        <span>
                          {offering.term} {offering.academic_year}
                        </span>
                        <span>•</span>
                        <span>{offering.courses.credits} {dict.enrollment.credits.toLowerCase()}</span>
                        <span>•</span>
                        <Badge variant={offering.courses.type === "Mandatory" ? "default" : "secondary"}>
                          {offering.courses.type}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {enrolled && (
                        <Badge variant="default" className="gap-1">
                          <Check className="h-3 w-3" />
                          {dict.enrollment.enrolled}
                        </Badge>
                      )}
                      {offering.capacity && (
                        <Badge variant={isFull ? "destructive" : "outline"} className="gap-1">
                          <Users className="h-3 w-3" />
                          {enrollmentCount}/{offering.capacity}
                        </Badge>
                      )}
                      {!offering.capacity && enrollmentCount > 0 && (
                        <Badge variant="outline" className="gap-1">
                          <Users className="h-3 w-3" />
                          {enrollmentCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent>
                  <div className="flex gap-2">
                    {enrolled ? (
                      <Button
                        onClick={() => handleUnenroll(enrollmentId!)}
                        disabled={isPending}
                        variant="outline"
                        size="sm"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            {dict.enrollment.unenroll}...
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            {dict.enrollment.unenroll}
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleEnroll(offering.id)}
                        disabled={isPending || isFull}
                        size="sm"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            {dict.enrollment.enroll}...
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4 mr-2" />
                            {isFull ? dict.appointments.full : dict.enrollment.enroll}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
