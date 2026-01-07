export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// Week 9 Types
export type TermType = 'final' | 'practical' | 'presentation';
export type RegistrationStatus = 'registered' | 'attended' | 'no_show' | 'cancelled';
export type ComponentKind = 'continuous' | 'final';

// Week 10 Types
export type ThesisStatus = 'in_progress' | 'submitted' | 'defended' | 'archived';
export type SubmissionStatus = 'pending' | 'accepted' | 'changes_requested';
export type ReviewRole = 'leader' | 'opponent' | 'committee';
export type RequestStatus = 'pending' | 'approved' | 'rejected';

// Week 9: Grade Scale
export interface GradeScaleRow {
  id: string;
  letter: string;
  min_percentage: number;
  max_percentage: number;
  gpa_points: number;
  created_at: string;
}

export interface GradeScaleInsert {
  id?: string;
  letter: string;
  min_percentage: number;
  max_percentage: number;
  gpa_points: number;
}

export interface GradeScaleUpdate {
  letter?: string;
  min_percentage?: number;
  max_percentage?: number;
  gpa_points?: number;
}

// Week 9: Exam Terms
export interface ExamTermRow {
  id: string;
  offering_id: string;
  type: TermType;
  starts_at: string;
  duration_min: number;
  room: string | null;
  capacity: number;
  registration_open: boolean;
  notes: string | null;
  component_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ExamTermInsert {
  id?: string;
  offering_id: string;
  type: TermType;
  starts_at: string;
  duration_min: number;
  room?: string | null;
  capacity: number;
  registration_open?: boolean;
  notes?: string | null;
  component_id?: string | null;
  created_by: string;
}

export interface ExamTermUpdate {
  type?: TermType;
  starts_at?: string;
  duration_min?: number;
  room?: string | null;
  capacity?: number;
  registration_open?: boolean;
  notes?: string | null;
  component_id?: string | null;
  updated_at?: string;
}

// Week 9: Exam Registrations
export interface ExamRegistrationRow {
  id: string;
  term_id: string;
  student_id: string;
  status: RegistrationStatus;
  registered_at: string;
  updated_at: string;
}

export interface ExamRegistrationInsert {
  id?: string;
  term_id: string;
  student_id: string;
  status?: RegistrationStatus;
}

export interface ExamRegistrationUpdate {
  status?: RegistrationStatus;
  updated_at?: string;
}

// Week 9: Assessment Components
export interface AssessmentComponentRow {
  id: string;
  offering_id: string;
  name: string;
  weight_pct: number;
  kind: ComponentKind;
  max_points: number;
  order_index: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AssessmentComponentInsert {
  id?: string;
  offering_id: string;
  name: string;
  weight_pct: number;
  kind: ComponentKind;
  max_points: number;
  order_index?: number;
  created_by: string;
}

export interface AssessmentComponentUpdate {
  name?: string;
  weight_pct?: number;
  kind?: ComponentKind;
  max_points?: number;
  order_index?: number;
  updated_at?: string;
}

// Week 9: Component Grades
export interface ComponentGradeRow {
  id: string;
  component_id: string;
  student_id: string;
  points_earned: number;
  graded_by: string;
  graded_at: string;
  updated_at: string;
}

export interface ComponentGradeInsert {
  id?: string;
  component_id: string;
  student_id: string;
  points_earned: number;
  graded_by: string;
}

export interface ComponentGradeUpdate {
  points_earned?: number;
  graded_by?: string;
  graded_at?: string;
  updated_at?: string;
}

// Week 9: Final Grades
export interface FinalGradeRow {
  id: string;
  offering_id: string;
  student_id: string;
  percentage_score: number;
  letter: string;
  gpa_points: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FinalGradeInsert {
  id?: string;
  offering_id: string;
  student_id: string;
  percentage_score: number;
  letter: string;
  gpa_points: number;
  published_at?: string | null;
}

export interface FinalGradeUpdate {
  percentage_score?: number;
  letter?: string;
  gpa_points?: number;
  published_at?: string | null;
  updated_at?: string;
}

// Week 9: Materials
export interface MaterialRow {
  id: string;
  offering_id: string;
  title: string;
  description: string | null;
  storage_path: string;
  uploaded_by: string;
  uploaded_at: string;
}

export interface MaterialInsert {
  id?: string;
  offering_id: string;
  title: string;
  description?: string | null;
  storage_path: string;
  uploaded_by: string;
}

export interface MaterialUpdate {
  title?: string;
  description?: string | null;
  storage_path?: string;
  uploaded_at?: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
      };
      roles: {
        Row: RoleRow;
        Insert: RoleInsert;
        Update: RoleUpdate;
      };
      user_roles: {
        Row: UserRoleRow;
        Insert: UserRoleInsert;
        Update: UserRoleUpdate;
      };
      programs: {
        Row: ProgramRow;
        Insert: ProgramInsert;
        Update: ProgramUpdate;
      };
      courses: {
        Row: CourseRow;
        Insert: CourseInsert;
        Update: CourseUpdate;
      };
      course_offerings: {
        Row: CourseOfferingRow;
        Insert: CourseOfferingInsert;
        Update: CourseOfferingUpdate;
      };
      enrollments: {
        Row: EnrollmentRow;
        Insert: EnrollmentInsert;
        Update: EnrollmentUpdate;
      };
      class_sections: {
        Row: ClassSectionRow;
        Insert: ClassSectionInsert;
        Update: ClassSectionUpdate;
      };
      class_meetings: {
        Row: ClassMeetingRow;
        Insert: ClassMeetingInsert;
        Update: ClassMeetingUpdate;
      };
      class_registrations: {
        Row: ClassRegistrationRow;
        Insert: ClassRegistrationInsert;
        Update: ClassRegistrationUpdate;
      };
      grade_scale: {
        Row: GradeScaleRow;
        Insert: GradeScaleInsert;
        Update: GradeScaleUpdate;
      };
      exam_terms: {
        Row: ExamTermRow;
        Insert: ExamTermInsert;
        Update: ExamTermUpdate;
      };
      exam_registrations: {
        Row: ExamRegistrationRow;
        Insert: ExamRegistrationInsert;
        Update: ExamRegistrationUpdate;
      };
      assessment_components: {
        Row: AssessmentComponentRow;
        Insert: AssessmentComponentInsert;
        Update: AssessmentComponentUpdate;
      };
      component_grades: {
        Row: ComponentGradeRow;
        Insert: ComponentGradeInsert;
        Update: ComponentGradeUpdate;
      };
      final_grades: {
        Row: FinalGradeRow;
        Insert: FinalGradeInsert;
        Update: FinalGradeUpdate;
      };
      materials: {
        Row: MaterialRow;
        Insert: MaterialInsert;
        Update: MaterialUpdate;
      };
      thesis_topics: {
        Row: ThesisTopicRow;
        Insert: ThesisTopicInsert;
        Update: ThesisTopicUpdate;
      };
      theses: {
        Row: ThesisRow;
        Insert: ThesisInsert;
        Update: ThesisUpdate;
      };
      thesis_milestones: {
        Row: ThesisMilestoneRow;
        Insert: ThesisMilestoneInsert;
        Update: ThesisMilestoneUpdate;
      };
      thesis_milestone_submissions: {
        Row: ThesisMilestoneSubmissionRow;
        Insert: ThesisMilestoneSubmissionInsert;
        Update: ThesisMilestoneSubmissionUpdate;
      };
      thesis_reviews: {
        Row: ThesisReviewRow;
        Insert: ThesisReviewInsert;
        Update: ThesisReviewUpdate;
      };
      thesis_files: {
        Row: ThesisFileRow;
        Insert: ThesisFileInsert;
        Update: ThesisFileUpdate;
      };
      thesis_assignment_requests: {
        Row: ThesisAssignmentRequestRow;
        Insert: ThesisAssignmentRequestInsert;
        Update: ThesisAssignmentRequestUpdate;
      };
    };
  };
}

export interface ProfileRow {
  id: string;
  full_name: string | null;
  phone: string | null;
  birth_date: string | null;
  email: string | null;
  personal_email: string | null;
  program: string | null;
  degree: string | null;
  year: string | null;
  address_permanent: AddressJson | null;
  address_correspondence: AddressJson | null;
  iban: string | null;
  bank_name: string | null;
  consents: ConsentsJson | null;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileInsert {
  id: string;
  full_name?: string | null;
  phone?: string | null;
  birth_date?: string | null;
  email?: string | null;
  personal_email?: string | null;
  program?: string | null;
  degree?: string | null;
  year?: string | null;
  address_permanent?: AddressJson | null;
  address_correspondence?: AddressJson | null;
  iban?: string | null;
  bank_name?: string | null;
  consents?: ConsentsJson | null;
  avatar_path?: string | null;
}

export interface ProfileUpdate {
  full_name?: string | null;
  phone?: string | null;
  birth_date?: string | null;
  email?: string | null;
  personal_email?: string | null;
  program?: string | null;
  degree?: string | null;
  year?: string | null;
  address_permanent?: AddressJson | null;
  address_correspondence?: AddressJson | null;
  iban?: string | null;
  bank_name?: string | null;
  consents?: ConsentsJson | null;
  avatar_path?: string | null;
}

export interface AddressJson {
  street?: string;
  city?: string;
  postalCode?: string;
  country?: string;
}

export interface ConsentsJson {
  dataProcessing?: boolean;
  photoPublishing?: boolean;
  thirdPartySharing?: boolean;
  marketingCommunication?: boolean;
}

// =====================================================
// Week 7: Roles, Enrollment, Timetable Types
// =====================================================

export interface RoleRow {
  id: string;
  created_at: string;
}

export interface RoleInsert {
  id: string;
}

export interface RoleUpdate {
  id?: string;
}

export interface UserRoleRow {
  user_id: string;
  role_id: string;
  created_at: string;
}

export interface UserRoleInsert {
  user_id: string;
  role_id: string;
}

export interface UserRoleUpdate {
  user_id?: string;
  role_id?: string;
}

export type DegreeLevel = 'bachelor' | 'master' | 'phd';

export interface ProgramRow {
  id: string;
  code: string;
  name: string;
  degree_level: DegreeLevel;
  created_at: string;
  updated_at: string;
}

export interface ProgramInsert {
  id?: string;
  code: string;
  name: string;
  degree_level: DegreeLevel;
}

export interface ProgramUpdate {
  code?: string;
  name?: string;
  degree_level?: DegreeLevel;
  updated_at?: string;
}

export type CourseType = 'Mandatory' | 'Elective';

export interface CourseRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  type: CourseType;
  created_at: string;
  updated_at: string;
}

export interface CourseInsert {
  id?: string;
  code: string;
  name: string;
  credits: number;
  type: CourseType;
}

export interface CourseUpdate {
  code?: string;
  name?: string;
  credits?: number;
  type?: CourseType;
  updated_at?: string;
}

export type Term = 'Fall' | 'Spring' | 'Summer';

export interface CourseOfferingRow {
  id: string;
  course_id: string;
  program_id: string;
  teacher_id: string;
  term: Term;
  academic_year: string;
  capacity: number | null;
  is_open: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseOfferingInsert {
  id?: string;
  course_id: string;
  program_id: string;
  teacher_id: string;
  term: Term;
  academic_year: string;
  capacity?: number | null;
  is_open?: boolean;
}

export interface CourseOfferingUpdate {
  course_id?: string;
  program_id?: string;
  teacher_id?: string;
  term?: Term;
  academic_year?: string;
  capacity?: number | null;
  is_open?: boolean;
  updated_at?: string;
}

export interface EnrollmentRow {
  id: string;
  offering_id: string;
  student_id: string;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentInsert {
  id?: string;
  offering_id: string;
  student_id: string;
}

export interface EnrollmentUpdate {
  offering_id?: string;
  student_id?: string;
  updated_at?: string;
}

export interface ClassSectionRow {
  id: string;
  offering_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ClassSectionInsert {
  id?: string;
  offering_id: string;
  name: string;
}

export interface ClassSectionUpdate {
  offering_id?: string;
  name?: string;
  updated_at?: string;
}

export interface ClassMeetingRow {
  id: string;
  section_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string;
  created_at: string;
  updated_at: string;
}

export interface ClassMeetingInsert {
  id?: string;
  section_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string;
}

export interface ClassMeetingUpdate {
  section_id?: string;
  day_of_week?: number;
  start_time?: string;
  end_time?: string;
  room?: string;
  updated_at?: string;
}

export interface ClassRegistrationRow {
  id: string;
  section_id: string;
  student_id: string;
  created_at: string;
  updated_at: string;
}

export interface ClassRegistrationInsert {
  id?: string;
  section_id: string;
  student_id: string;
}

export interface ClassRegistrationUpdate {
  section_id?: string;
  student_id?: string;
  updated_at?: string;
}

// ============================================
// Week 8: Accommodation Types
// ============================================

export interface AcademicYearRow {
  id: string;
  label: string;
  created_at: string;
  updated_at: string;
}

export interface AcademicYearInsert {
  id: string;
  label: string;
}

export interface AcademicYearUpdate {
  label?: string;
  updated_at?: string;
}

export interface AccomDormRow {
  id: string;
  name: string;
  code: string;
  address: string;
  campus: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccomDormInsert {
  id?: string;
  name: string;
  code: string;
  address: string;
  campus?: string | null;
  active?: boolean;
}

export interface AccomDormUpdate {
  name?: string;
  code?: string;
  address?: string;
  campus?: string | null;
  active?: boolean;
  updated_at?: string;
}

export interface AccomRoomRow {
  id: string;
  dorm_id: string;
  block: string | null;
  room_number: string;
  floor: number | null;
  capacity: number;
  gender_policy: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AccomRoomInsert {
  id?: string;
  dorm_id: string;
  block?: string | null;
  room_number: string;
  floor?: number | null;
  capacity?: number;
  gender_policy?: string | null;
  active?: boolean;
}

export interface AccomRoomUpdate {
  dorm_id?: string;
  block?: string | null;
  room_number?: string;
  floor?: number | null;
  capacity?: number;
  gender_policy?: string | null;
  active?: boolean;
  updated_at?: string;
}

export type ApplicationStatus = 'draft' | 'submitted' | 'under_review' | 'accepted' | 'rejected';

export interface AccomApplicationRow {
  id: string;
  user_id: string;
  academic_year: string;
  status: ApplicationStatus;
  total_points: number;
  submitted_at: string | null;
  decided_at: string | null;
  decision_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccomApplicationInsert {
  id?: string;
  user_id: string;
  academic_year: string;
  status?: ApplicationStatus;
  total_points?: number;
  submitted_at?: string | null;
  decided_at?: string | null;
  decision_by?: string | null;
  notes?: string | null;
}

export interface AccomApplicationUpdate {
  academic_year?: string;
  status?: ApplicationStatus;
  total_points?: number;
  submitted_at?: string | null;
  decided_at?: string | null;
  decision_by?: string | null;
  notes?: string | null;
  updated_at?: string;
}

export type CriterionType = 'boolean' | 'number' | 'enum';

export interface AccomEvalCriterionRow {
  id: string;
  code: string;
  label: string;
  type: CriterionType;
  weight: number;
  max_points: number;
  active: boolean;
  order_index: number | null;
  created_at: string;
  updated_at: string;
}

export interface AccomEvalCriterionInsert {
  id?: string;
  code: string;
  label: string;
  type: CriterionType;
  weight?: number;
  max_points: number;
  active?: boolean;
  order_index?: number | null;
}

export interface AccomEvalCriterionUpdate {
  code?: string;
  label?: string;
  type?: CriterionType;
  weight?: number;
  max_points?: number;
  active?: boolean;
  order_index?: number | null;
  updated_at?: string;
}

export interface AccomEvaluationRow {
  id: string;
  application_id: string;
  criterion_id: string;
  answer_boolean: boolean | null;
  answer_number: number | null;
  answer_text: string | null;
  points_awarded: number;
  created_at: string;
  updated_at: string;
}

export interface AccomEvaluationInsert {
  id?: string;
  application_id: string;
  criterion_id: string;
  answer_boolean?: boolean | null;
  answer_number?: number | null;
  answer_text?: string | null;
  points_awarded?: number;
}

export interface AccomEvaluationUpdate {
  answer_boolean?: boolean | null;
  answer_number?: number | null;
  answer_text?: string | null;
  points_awarded?: number;
  updated_at?: string;
}

export type PaymentStatus = 'posted' | 'reconciled' | 'refunded';
export type FeeType = 'monthly_fee' | 'deposit' | 'other';

export interface AccomPaymentRow {
  id: string;
  user_id: string;
  application_id: string | null;
  academic_year: string;
  date: string;
  amount_cents: number;
  currency: string;
  bank_account: string;
  variable_symbol: string;
  description: string | null;
  fee_type: FeeType;
  status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export interface AccomPaymentInsert {
  id?: string;
  user_id: string;
  application_id?: string | null;
  academic_year: string;
  date: string;
  amount_cents: number;
  currency?: string;
  bank_account: string;
  variable_symbol: string;
  description?: string | null;
  fee_type: FeeType;
  status?: PaymentStatus;
}

export interface AccomPaymentUpdate {
  application_id?: string | null;
  date?: string;
  amount_cents?: number;
  currency?: string;
  bank_account?: string;
  variable_symbol?: string;
  description?: string | null;
  fee_type?: FeeType;
  status?: PaymentStatus;
  updated_at?: string;
}

// Week 10: Thesis Topics
export interface ThesisTopicRow {
  id: string;
  title: string;
  summary: string | null;
  faculty: string | null;
  department: string | null;
  degree_level: string | null;
  tags: string[];
  capacity: number;
  published: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ThesisTopicInsert {
  id?: string;
  title: string;
  summary?: string | null;
  faculty?: string | null;
  department?: string | null;
  degree_level?: string | null;
  tags?: string[];
  capacity?: number;
  published?: boolean;
  created_by: string;
}

export interface ThesisTopicUpdate {
  title?: string;
  summary?: string | null;
  faculty?: string | null;
  department?: string | null;
  degree_level?: string | null;
  tags?: string[];
  capacity?: number;
  published?: boolean;
  updated_at?: string;
}

// Week 10: Theses
export interface ThesisRow {
  id: string;
  student_id: string;
  topic_id: string | null;
  title: string;
  status: ThesisStatus;
  supervisor_id: string;
  co_supervisor_id: string | null;
  opponent_id: string | null;
  abstract: string | null;
  keywords: string[];
  primary_lang: string | null;
  secondary_lang: string | null;
  assigned_at: string | null;
  defense_at: string | null;
  final_grade_pct: number | null;
  final_grade_letter: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ThesisInsert {
  id?: string;
  student_id: string;
  topic_id?: string | null;
  title: string;
  status?: ThesisStatus;
  supervisor_id: string;
  co_supervisor_id?: string | null;
  opponent_id?: string | null;
  abstract?: string | null;
  keywords?: string[];
  primary_lang?: string | null;
  secondary_lang?: string | null;
  assigned_at?: string | null;
  defense_at?: string | null;
  final_grade_pct?: number | null;
  final_grade_letter?: string | null;
  published_at?: string | null;
}

export interface ThesisUpdate {
  topic_id?: string | null;
  title?: string;
  status?: ThesisStatus;
  supervisor_id?: string;
  co_supervisor_id?: string | null;
  opponent_id?: string | null;
  abstract?: string | null;
  keywords?: string[];
  primary_lang?: string | null;
  secondary_lang?: string | null;
  assigned_at?: string | null;
  defense_at?: string | null;
  final_grade_pct?: number | null;
  final_grade_letter?: string | null;
  published_at?: string | null;
  updated_at?: string;
}

// Week 10: Thesis Milestones
export interface ThesisMilestoneRow {
  id: string;
  thesis_id: string;
  name: string;
  order_index: number;
  due_at: string | null;
  required: boolean;
  weight_pct: number | null;
  created_at: string;
  updated_at: string;
}

export interface ThesisMilestoneInsert {
  id?: string;
  thesis_id: string;
  name: string;
  order_index: number;
  due_at?: string | null;
  required?: boolean;
  weight_pct?: number | null;
}

export interface ThesisMilestoneUpdate {
  name?: string;
  order_index?: number;
  due_at?: string | null;
  required?: boolean;
  weight_pct?: number | null;
  updated_at?: string;
}

// Week 10: Thesis Milestone Submissions
export interface ThesisMilestoneSubmissionRow {
  id: string;
  milestone_id: string;
  student_id: string;
  submitted_at: string;
  status: SubmissionStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ThesisMilestoneSubmissionInsert {
  id?: string;
  milestone_id: string;
  student_id: string;
  submitted_at?: string;
  status?: SubmissionStatus;
  note?: string | null;
}

export interface ThesisMilestoneSubmissionUpdate {
  status?: SubmissionStatus;
  note?: string | null;
  updated_at?: string;
}

// Week 10: Thesis Reviews
export interface ThesisReviewRow {
  id: string;
  thesis_id: string;
  role: ReviewRole;
  reviewer_id: string;
  score_pct: number | null;
  notes: string | null;
  review_file_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ThesisReviewInsert {
  id?: string;
  thesis_id: string;
  role: ReviewRole;
  reviewer_id: string;
  score_pct?: number | null;
  notes?: string | null;
  review_file_path?: string | null;
}

export interface ThesisReviewUpdate {
  score_pct?: number | null;
  notes?: string | null;
  review_file_path?: string | null;
  updated_at?: string;
}

// Week 10: Thesis Files
export interface ThesisFileRow {
  id: string;
  thesis_id: string;
  milestone_id: string | null;
  owner_id: string;
  file_path: string;
  title: string | null;
  size_bytes: number | null;
  uploaded_at: string;
}

export interface ThesisFileInsert {
  id?: string;
  thesis_id: string;
  milestone_id?: string | null;
  owner_id: string;
  file_path: string;
  title?: string | null;
  size_bytes?: number | null;
}

export interface ThesisFileUpdate {
  title?: string | null;
  size_bytes?: number | null;
}

// Week 10: Thesis Assignment Requests
export interface ThesisAssignmentRequestRow {
  id: string;
  topic_id: string;
  student_id: string;
  motivation_text: string | null;
  status: RequestStatus;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
}

export interface ThesisAssignmentRequestInsert {
  id?: string;
  topic_id: string;
  student_id: string;
  motivation_text?: string | null;
  status?: RequestStatus;
  decided_by?: string | null;
  decided_at?: string | null;
}

export interface ThesisAssignmentRequestUpdate {
  motivation_text?: string | null;
  status?: RequestStatus;
  decided_by?: string | null;
  decided_at?: string | null;
}

// Week 11 Types
export type CertificateType = 'study_confirmation' | 'accommodation_contract';
export type CertificateLanguage = 'en' | 'sk';
export type CertificateStatus = 'draft' | 'generated' | 'requested_official' | 'fulfilled' | 'failed';
export type PrintJobStatus = 'pending' | 'running' | 'completed' | 'failed';

// Week 11: Certificate Templates
export interface CertificateTemplateRow {
  id: string;
  type: CertificateType;
  version: number;
  language: CertificateLanguage;
  title: string;
  schema_json: Json;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificateTemplateInsert {
  id?: string;
  type: CertificateType;
  version?: number;
  language: CertificateLanguage;
  title: string;
  schema_json: Json;
  is_active?: boolean;
  created_by?: string | null;
}

export interface CertificateTemplateUpdate {
  title?: string;
  schema_json?: Json;
  is_active?: boolean;
  updated_at?: string;
}

// Week 11: Certificate Requests
export interface CertificateRequestRow {
  id: string;
  user_id: string;
  type: CertificateType;
  language: CertificateLanguage;
  purpose: string | null;
  academic_year: string;
  status: CertificateStatus;
  generated_file_path: string | null;
  official_file_path: string | null;
  notes: string | null;
  created_at: string;
  generated_at: string | null;
  fulfilled_at: string | null;
  fulfilled_by: string | null;
  updated_at: string;
}

export interface CertificateRequestInsert {
  id?: string;
  user_id: string;
  type: CertificateType;
  language: CertificateLanguage;
  purpose?: string | null;
  academic_year: string;
  status?: CertificateStatus;
  generated_file_path?: string | null;
  official_file_path?: string | null;
  notes?: string | null;
}

export interface CertificateRequestUpdate {
  purpose?: string | null;
  status?: CertificateStatus;
  generated_file_path?: string | null;
  official_file_path?: string | null;
  notes?: string | null;
  generated_at?: string | null;
  fulfilled_at?: string | null;
  fulfilled_by?: string | null;
  updated_at?: string;
}

// Week 11: Print Jobs
export interface PrintJobRow {
  id: string;
  request_id: string;
  engine: string;
  status: PrintJobStatus;
  log_text: string | null;
  started_at: string;
  finished_at: string | null;
}

export interface PrintJobInsert {
  id?: string;
  request_id: string;
  engine: string;
  status: PrintJobStatus;
  log_text?: string | null;
  started_at?: string;
  finished_at?: string | null;
}

export interface PrintJobUpdate {
  status?: PrintJobStatus;
  log_text?: string | null;
  finished_at?: string | null;
}

// Week 11: Messages
export interface MessageRow {
  id: string;
  sender_id: string;
  subject: string;
  body_md: string;
  has_attachments: boolean;
  created_at: string;
}

export interface MessageInsert {
  id?: string;
  sender_id: string;
  subject: string;
  body_md: string;
  has_attachments?: boolean;
}

export interface MessageUpdate {
  subject?: string;
  body_md?: string;
  has_attachments?: boolean;
}

// Week 11: Message Recipients
export interface MessageRecipientRow {
  id: string;
  message_id: string;
  recipient_id: string;
  read_at: string | null;
  archived: boolean;
  created_at: string;
}

export interface MessageRecipientInsert {
  id?: string;
  message_id: string;
  recipient_id: string;
  read_at?: string | null;
  archived?: boolean;
}

export interface MessageRecipientUpdate {
  read_at?: string | null;
  archived?: boolean;
}

// Week 11: Message Attachments
export interface MessageAttachmentRow {
  id: string;
  message_id: string;
  file_path: string;
  filename: string;
  size_bytes: number;
  mime: string;
  created_at: string;
}

export interface MessageAttachmentInsert {
  id?: string;
  message_id: string;
  file_path: string;
  filename: string;
  size_bytes: number;
  mime: string;
}

export interface MessageAttachmentUpdate {
  filename?: string;
  size_bytes?: number;
  mime?: string;
}
