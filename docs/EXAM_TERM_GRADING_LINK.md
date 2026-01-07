# Exam Term to Assessment Component Linking

## Overview
This feature automatically syncs exam term attendance with grading. When a teacher marks a student as "attended" for an exam term that's linked to an assessment component, the student's grade for that component is automatically set to the maximum points.

## Database Changes

### 1. Run the SQL Migration
Execute the SQL file in your Supabase SQL editor:
```bash
supabase/sql/link_exam_terms_to_components.sql
```

This will:
- Add `component_id` column to `exam_terms` table
- Create a trigger `sync_exam_attendance_to_grade()` that runs when `exam_registrations.status` is updated to "attended"
- Create an index on the new foreign key

### 2. How It Works

**For Teachers:**
1. Go to **Teaching > [Course] > Terms**
2. When creating a new exam term, you'll see an optional field: "Linked Assessment Component"
3. Select an assessment component (e.g., "Final Exam") to link it
4. When you mark a student's attendance as "attended", their grade for that component is automatically set to `max_points`

**Example Workflow:**
1. Create assessment component: "Final Exam" (60% weight, 60 max points)
2. Create exam term: "Final Exam - December 20" and link it to "Final Exam" component
3. Students register for the term
4. On exam day, mark students as "attended"
5. ✨ Their grade (60/60) is automatically added to the Grading table
6. The final grade calculation trigger runs automatically

**For Students:**
- Students register for exam terms as usual
- Once marked as "attended", their grade appears in Studies > [Course] > Assessment Components

## Benefits
- **Less manual work**: No need to manually enter grades for exams with simple pass/fail
- **Instant feedback**: Students see their grade immediately after attendance is marked
- **Consistency**: All students who attended get the same grade (max points)
- **Flexibility**: This is optional - you can still use manual grading for any component

## Notes
- The component link is optional - terms without a linked component work as before
- You can still manually adjust grades in the Grading page after attendance is marked
- The trigger only runs when status changes TO "attended" (not from "attended" to something else)
- If a student already has a grade for the component, it will be overwritten with max_points
