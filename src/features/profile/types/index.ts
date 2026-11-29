export interface UserRole {
  role_id: string;
  role_name: string;
}

export interface UserProfile {
  full_name: string;
  id: string;
  user_status: "Pending" | "Approve" | "Reject";
  email: string;
  gender: string;
  phone: string;
  address: string | null;
  image: string | null;
  status: string;
  company_name: string | null;
  pan_number: string | null;
  pan_image: string | null;
  roles: UserRole[];
}

export interface UserProfileResponse {
  type: string;
  message: string;
  data: UserProfile;
}

export type LoyaltyPointResponse = {
  type: string;
  message: string;
  loyalitypoint: string;
};
