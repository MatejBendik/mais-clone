"use client";

/**
 * Offering Details Component
 * Manage sections and meetings
 */

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createSection, createMeeting, updateMeeting, deleteSection, deleteMeeting } from "../../actions";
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
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Trash2, Loader2, Clock, MapPin, Pencil } from "lucide-react";

interface Section {
  id: string;
  name: string;
  offering_id: string;
  max_capacity: number | null;
  created_at: string;
}

interface Meeting {
  id: string;
  section_id: string;
  name: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
}

interface OfferingDetailsProps {
  offeringId: string;
  sections: Section[];
  meetings: Meeting[];
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function OfferingDetails({ offeringId, sections, meetings }: OfferingDetailsProps) {
  const [isPending, startTransition] = useTransition();
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [isAddMeetingOpen, setIsAddMeetingOpen] = useState(false);
  const [isEditMeetingOpen, setIsEditMeetingOpen] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);

  const handleAddSection = (formData: FormData) => {
    startTransition(async () => {
      formData.append("offering_id", offeringId);
      const result = await createSection(formData);

      if (result.error) {
        toast.error("Error", { description: result.error });
      } else if (result.success) {
        toast.success("Success", { description: "Section created" });
        setIsAddSectionOpen(false);
      }
    });
  };

  const handleAddMeeting = (formData: FormData) => {
    startTransition(async () => {
      formData.append("offering_id", offeringId);
      const result = await createMeeting(formData);

      if (result.error) {
        toast.error("Error", { description: result.error });
      } else if (result.success) {
        toast.success("Success", { description: "Meeting created" });
        setIsAddMeetingOpen(false);
        setSelectedSectionId("");
      }
    });
  };

  const handleEditMeeting = (formData: FormData) => {
    startTransition(async () => {
      formData.append("offering_id", offeringId);
      const result = await updateMeeting(formData);

      if (result.error) {
        toast.error("Error", { description: result.error });
      } else if (result.success) {
        toast.success("Success", { description: "Meeting updated" });
        setIsEditMeetingOpen(false);
        setEditingMeeting(null);
      }
    });
  };

  const handleDeleteSection = (sectionId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("section_id", sectionId);
      const result = await deleteSection(formData);

      if (result.error) {
        toast.error("Error", { description: result.error });
      } else if (result.success) {
        toast.success("Success", { description: "Section deleted" });
      }
    });
  };

  const handleDeleteMeeting = (meetingId: string) => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append("meeting_id", meetingId);
      const result = await deleteMeeting(formData);

      if (result.error) {
        toast.error("Error", { description: result.error });
      } else if (result.success) {
        toast.success("Success", { description: "Meeting deleted" });
      }
    });
  };

  const getSectionMeetings = (sectionId: string) => {
    return meetings.filter((m) => m.section_id === sectionId);
  };

  return (
    <div className="space-y-6">
      {/* Add Section Dialog */}
      <Dialog open={isAddSectionOpen} onOpenChange={setIsAddSectionOpen}>
        <DialogTrigger asChild>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Section
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Section</DialogTitle>
            <DialogDescription>Create a new section for this offering</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddSection(new FormData(e.currentTarget));
            }}
          >
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="section_code">Section Code</Label>
                <Input
                  id="section_code"
                  name="section_code"
                  placeholder="e.g., A, B, 01, 02"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_capacity">Max Capacity (optional)</Label>
                <Input id="max_capacity" name="max_capacity" type="number" min="1" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddSectionOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Section"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Sections List */}
      {sections.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h3 className="text-lg font-medium mb-2">No sections yet</h3>
            <p className="text-muted-foreground mb-4">
              Create sections to organize your class meetings
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => {
            const sectionMeetings = getSectionMeetings(section.id);

            return (
              <Card key={section.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Section {section.name}</CardTitle>
                      {section.max_capacity && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Max capacity: {section.max_capacity}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{sectionMeetings.length} meetings</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedSectionId(section.id);
                          setIsAddMeetingOpen(true);
                        }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Meeting
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Section</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this section? This will also delete all meetings associated with it. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteSection(section.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {sectionMeetings.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No meetings scheduled</p>
                  ) : (
                    <div className="space-y-2">
                      {sectionMeetings.map((meeting) => (
                        <div
                          key={meeting.id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center gap-4">
                            <Badge>{DAYS[meeting.day_of_week - 1]}</Badge>
                            {meeting.name && (
                              <Badge variant="secondary">{meeting.name}</Badge>
                            )}
                            <div className="flex items-center gap-2 text-sm">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span>
                                {meeting.start_time.slice(0, 5)} - {meeting.end_time.slice(0, 5)}
                              </span>
                            </div>
                            {meeting.room && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <MapPin className="h-4 w-4" />
                                <span>{meeting.room}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingMeeting(meeting);
                                setIsEditMeetingOpen(true);
                              }}
                              disabled={isPending}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Meeting</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this meeting ({DAYS[meeting.day_of_week - 1]} {meeting.start_time.slice(0, 5)} - {meeting.end_time.slice(0, 5)})? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteMeeting(meeting.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Meeting Dialog */}
      <Dialog open={isAddMeetingOpen} onOpenChange={setIsAddMeetingOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Meeting</DialogTitle>
            <DialogDescription>Schedule a class meeting</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddMeeting(new FormData(e.currentTarget));
            }}
          >
            <input type="hidden" name="section_id" value={selectedSectionId} />
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="add_name">Meeting Type (optional)</Label>
                <Select name="name">
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Lecture">Lecture</SelectItem>
                    <SelectItem value="Lab">Lab</SelectItem>
                    <SelectItem value="Exercise">Exercise</SelectItem>
                    <SelectItem value="Seminar">Seminar</SelectItem>
                    <SelectItem value="Tutorial">Tutorial</SelectItem>
                    <SelectItem value="Workshop">Workshop</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="day_of_week">Day of Week</Label>
                <Select name="day_of_week" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select day" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS.map((day, index) => (
                      <SelectItem key={index} value={(index + 1).toString()}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_time">Start Time</Label>
                  <Input id="start_time" name="start_time" type="time" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_time">End Time</Label>
                  <Input id="end_time" name="end_time" type="time" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="room">Room (optional)</Label>
                <Input id="room" name="room" placeholder="e.g., L9-A514" />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAddMeetingOpen(false);
                  setSelectedSectionId("");
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Meeting"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Meeting Dialog */}
      <Dialog open={isEditMeetingOpen} onOpenChange={(open) => {
        setIsEditMeetingOpen(open);
        if (!open) setEditingMeeting(null);
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Meeting</DialogTitle>
            <DialogDescription>Update the meeting details</DialogDescription>
          </DialogHeader>
          {editingMeeting && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleEditMeeting(new FormData(e.currentTarget));
              }}
            >
              <input type="hidden" name="meeting_id" value={editingMeeting.id} />
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_name">Meeting Type (optional)</Label>
                  <Select name="name" defaultValue={editingMeeting.name || undefined}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Lecture">Lecture</SelectItem>
                      <SelectItem value="Lab">Lab</SelectItem>
                      <SelectItem value="Exercise">Exercise</SelectItem>
                      <SelectItem value="Seminar">Seminar</SelectItem>
                      <SelectItem value="Tutorial">Tutorial</SelectItem>
                      <SelectItem value="Workshop">Workshop</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_day_of_week">Day of Week</Label>
                  <Select name="day_of_week" defaultValue={editingMeeting.day_of_week.toString()} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select day" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS.map((day, index) => (
                        <SelectItem key={index} value={(index + 1).toString()}>
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_start_time">Start Time</Label>
                    <Input 
                      id="edit_start_time" 
                      name="start_time" 
                      type="time" 
                      defaultValue={editingMeeting.start_time.slice(0, 5)} 
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit_end_time">End Time</Label>
                    <Input 
                      id="edit_end_time" 
                      name="end_time" 
                      type="time" 
                      defaultValue={editingMeeting.end_time.slice(0, 5)} 
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_room">Room (optional)</Label>
                  <Input 
                    id="edit_room" 
                    name="room" 
                    placeholder="e.g., L9-A514" 
                    defaultValue={editingMeeting.room || ""} 
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditMeetingOpen(false);
                    setEditingMeeting(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
