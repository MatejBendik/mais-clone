"use client";

/**
 * Schedule View Component with Week Grid and Section Registration
 */

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registerForSection, unregisterFromSection } from "./actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, X, Calendar, List } from "lucide-react";

interface ScheduleViewProps {
  registrations: any[];
  availableSections: any[];
  availableMeetings: any[];
  dict: any;
}

export function ScheduleView({
  registrations,
  availableSections,
  availableMeetings,
  dict,
}: ScheduleViewProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  const DAYS = [
    dict.schedule.monday,
    dict.schedule.tuesday,
    dict.schedule.wednesday,
    dict.schedule.thursday,
    dict.schedule.friday,
    dict.schedule.saturday,
    dict.schedule.sunday
  ];

  const TIME_SLOTS = [
    "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", 
    "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"
  ];

  // Build week grid data structure
  const buildWeekGrid = () => {
    const grid: Record<number, any[]> = {};
    
    registrations.forEach((reg: any) => {
      const meetings = Array.isArray((reg as any).class_meetings)
        ? (reg as any).class_meetings
        : [(reg as any).class_meetings];

      meetings.forEach((meeting: any) => {
        if (!grid[meeting.day_of_week]) {
          grid[meeting.day_of_week] = [];
        }
        grid[meeting.day_of_week].push({
          registrationId: reg.id,
          section: reg.class_sections,
          meeting,
        });
      });
    });

    return grid;
  };

  const weekGrid = buildWeekGrid();

  const handleRegister = (sectionId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("section_id", sectionId);

      const result = await registerForSection(formData);

      if (result.error) {
        toast.error(dict.schedule.registrationFailed, {
          description: result.error,
        });
      } else if (result.success) {
        toast.success(dict.common.success, {
          description: dict.schedule.registeredSuccess,
        });
        setSelectedSection(null);
      }
    });
  };

  const handleUnregister = (registrationId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("registration_id", registrationId);

      const result = await unregisterFromSection(formData);

      if (result.error) {
        toast.error(dict.common.error, {
          description: result.error,
        });
      } else if (result.success) {
        toast.success(dict.common.success, {
          description: dict.schedule.unregisteredSuccess,
        });
      }
    });
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="week" className="w-full">
        <TabsList>
          <TabsTrigger value="week">
            <Calendar className="h-4 w-4 mr-2" />
            {dict.schedule.weekView}
          </TabsTrigger>
          <TabsTrigger value="list">
            <List className="h-4 w-4 mr-2" />
            {dict.schedule.listView}
          </TabsTrigger>
          <TabsTrigger value="register">
            <Plus className="h-4 w-4 mr-2" />
            {dict.schedule.register}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="week" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{dict.schedule.weeklySchedule}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="border p-2 bg-muted text-left w-20">{dict.schedule.time}</th>
                      {DAYS.map((day, idx) => (
                        <th key={day} className="border p-2 bg-muted text-center">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {TIME_SLOTS.map((time, timeIdx) => (
                      <tr key={time}>
                        <td className="border p-2 text-sm font-medium">{time}</td>
                        {DAYS.map((day, dayIdx) => {
                          const dayOfWeek = dayIdx + 1;
                          const dayMeetings = weekGrid[dayOfWeek] || [];
                          const slotHour = parseInt(time.split(':')[0], 10);
                          
                          // Find meetings that START in this time slot
                          const startingMeetings = dayMeetings.filter((item: any) => {
                            const startHour = parseInt(item.meeting.start_time.slice(0, 2), 10);
                            return startHour === slotHour;
                          });
                          
                          // Check if this cell is covered by a meeting that started earlier
                          const coveredByEarlierMeeting = dayMeetings.some((item: any) => {
                            const startHour = parseInt(item.meeting.start_time.slice(0, 2), 10);
                            const endHour = parseInt(item.meeting.end_time.slice(0, 2), 10);
                            const endMinutes = parseInt(item.meeting.end_time.slice(3, 5), 10);
                            // Adjust endHour if minutes > 0 (e.g., 11:30 should cover 11:00 slot)
                            const effectiveEndHour = endMinutes > 0 ? endHour + 1 : endHour;
                            return startHour < slotHour && slotHour < effectiveEndHour;
                          });
                          
                          // Skip rendering this cell if it's covered by rowSpan from above
                          if (coveredByEarlierMeeting) {
                            return null;
                          }
                          
                          // Deduplicate by meeting ID
                          const uniqueMeetings = startingMeetings.filter((item: any, index: number, self: any[]) =>
                            index === self.findIndex((m: any) => m.meeting.id === item.meeting.id)
                          );
                          
                          // Calculate rowSpan for meetings
                          const getRowSpan = (meeting: any) => {
                            const startHour = parseInt(meeting.start_time.slice(0, 2), 10);
                            const endHour = parseInt(meeting.end_time.slice(0, 2), 10);
                            const endMinutes = parseInt(meeting.end_time.slice(3, 5), 10);
                            // If end time has minutes (e.g., 11:30), we need an extra row
                            const span = endMinutes > 0 ? endHour - startHour + 1 : endHour - startHour;
                            return Math.max(1, span);
                          };
                          
                          // Get max rowSpan for this cell
                          const maxRowSpan = uniqueMeetings.length > 0 
                            ? Math.max(...uniqueMeetings.map((item: any) => getRowSpan(item.meeting)))
                            : 1;

                          return (
                            <td 
                              key={`${day}-${time}`} 
                              className="border p-1 align-top"
                              rowSpan={maxRowSpan > 1 ? maxRowSpan : undefined}
                            >
                              {uniqueMeetings.map((item: any) => {
                                const course = item.section?.course_offerings?.courses;
                                return (
                                  <div
                                    key={item.meeting.id}
                                    className="h-full p-2 bg-primary/10 rounded text-xs flex flex-col justify-between"
                                  >
                                    <div>
                                      <div className="font-medium">{course?.code}</div>
                                      {item.meeting.name && (
                                        <div className="text-muted-foreground font-medium">{item.meeting.name}</div>
                                      )}
                                      <div className="text-muted-foreground">
                                        {item.meeting.start_time.slice(0, 5)} - {item.meeting.end_time.slice(0, 5)}
                                      </div>
                                      <div className="text-muted-foreground">{item.meeting.room}</div>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 mt-1 w-full"
                                      onClick={() => handleUnregister(item.registrationId)}
                                      disabled={isPending}
                                    >
                                      <X className="h-3 w-3" />
                                    </Button>
                                  </div>
                                );
                              })}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{dict.schedule.myRegisteredSections}</CardTitle>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {dict.schedule.noSectionsYet}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{dict.schedule.course}</TableHead>
                      <TableHead>{dict.schedule.section}</TableHead>
                      <TableHead>{dict.schedule.scheduleLabel}</TableHead>
                      <TableHead>{dict.schedule.actions}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((reg: any) => {
                      const section = reg.class_sections;
                      const course = section?.course_offerings?.courses;
                      const meetings = Array.isArray((reg as any).class_meetings)
                        ? (reg as any).class_meetings
                        : [(reg as any).class_meetings];

                      return (
                        <TableRow key={reg.id}>
                          <TableCell className="font-medium">
                            {course?.code} - {course?.name}
                          </TableCell>
                          <TableCell>{section?.name}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {meetings.map((meeting: any, idx: number) => (
                                <div key={idx} className="text-sm">
                                  <Badge variant="outline" className="mr-2">
                                    {DAYS[meeting.day_of_week - 1]}
                                  </Badge>
                                  {meeting.name && (
                                    <Badge variant="secondary" className="mr-2">
                                      {meeting.name}
                                    </Badge>
                                  )}
                                  {meeting.start_time.slice(0, 5)} - {meeting.end_time.slice(0, 5)}
                                  {meeting.room && <>{" • "}{meeting.room}</>}
                                </div>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleUnregister(reg.id)}
                              disabled={isPending}
                            >
                              <X className="h-4 w-4 mr-1" />
                              {dict.schedule.unregister}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="register" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{dict.schedule.availableSections}</CardTitle>
            </CardHeader>
            <CardContent>
              {availableSections.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="mb-2">{dict.schedule.noAvailable}</p>
                  <p className="text-sm">
                    {dict.schedule.enrollmentRequired}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {availableSections.map((section: any) => {
                    const course = section.course_offerings?.courses;
                    const program = section.course_offerings?.programs;
                    const sectionMeetings = availableMeetings.filter(
                      (m: any) => m.section_id === section.id
                    );

                    // Only show sections that have meetings
                    if (sectionMeetings.length === 0) return null;

                    return (
                      <Card key={section.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="space-y-2">
                              <div>
                                <h3 className="font-semibold text-lg">
                                  {course?.code} - {course?.name}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                  {dict.schedule.section}: {section.name}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge>{program?.code}</Badge>
                                <Badge variant="outline">
                                  {section.course_offerings?.term}{" "}
                                  {section.course_offerings?.academic_year}
                                </Badge>
                                <Badge variant="outline">{course?.credits} {dict.schedule.credits}</Badge>
                              </div>
                              <div className="space-y-1 mt-2">
                                {sectionMeetings.map((meeting: any, idx: number) => (
                                  <div key={idx} className="text-sm text-muted-foreground">
                                    <Badge variant="outline" className="mr-2">
                                      {DAYS[meeting.day_of_week - 1]}
                                    </Badge>
                                    {meeting.name && (
                                      <Badge variant="secondary" className="mr-2">
                                        {meeting.name}
                                      </Badge>
                                    )}
                                    {meeting.start_time.slice(0, 5)} - {meeting.end_time.slice(0, 5)}
                                    {meeting.room && <>{" • "}{meeting.room}</>}
                                  </div>
                                ))}
                              </div>
                            </div>
                            <Button
                              onClick={() => handleRegister(section.id)}
                              disabled={isPending}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              {dict.schedule.register}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
