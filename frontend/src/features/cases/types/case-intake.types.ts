
export interface CaseIntake {
  id: string | null;
  case_id: string;
  clinic_id: string | null;
  law_firm_id: string | null;

  name: string | null;
  client_ph: string | null;
  email: string | null;
  marital_status: string | null;
  ssn: string | null;

  health_insurance: string | null;
  insurance_member_id: string | null;

  missed_days_of_work: string | null;
  employer: string | null;
  position_title: string | null;
  hours_per_week: string | null;

  date_of_loss: string | null;
  date_of_birth: string | null;
  ambulance: string | null;
  injuries: string | null;
  vehicle_drivable: string | null;
  vehicle_location: string | null;

  medical_provider: string | null;
  treatment: string | null;
  willing_to_receive_treatment: string | null;

  passengers: string | null;
  address: string | null;

  emergency_contact_name: string | null;
  emergency_contact_relationship: string | null;
  emergency_contact_phone: string | null;

  appointment_date: string | null;
  appointment_time: string | null;
  uber_required: string | null;

  referred_by: string | null;
  additional_notes: string | null;

  created_at: string | null;
  updated_at: string | null;
}

export type CaseIntakePayload = Omit<
  CaseIntake,
  "id" | "case_id" | "created_at" | "updated_at"
>;
