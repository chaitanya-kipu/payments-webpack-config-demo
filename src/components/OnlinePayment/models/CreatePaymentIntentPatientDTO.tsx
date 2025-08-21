export interface CreatePaymentIntentPatientDTO {
  systemSourcePatientId: string; // GUID format (e.g., "550e8400-e29b-41d4-a716-446655440000")
  firstName: string;
  middleName?: string | null;
  lastName: string;
  dateOfBirth?: string | null; // ISO date string
  ssn?: string | null;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
}
