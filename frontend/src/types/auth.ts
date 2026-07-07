export interface CustomerRegisterPayload {
  full_name: string
  mobile_number: string
  email: string
  village: string
  password: string
  confirm_password: string
}

export interface CustomerLoginPayload {
  mobile_number: string
  password: string
}

export interface OTPRequestPayload {
  mobile_number: string
}

export interface OTPVerifyPayload {
  mobile_number: string
  otp_code: string
}

export interface OTPRequestResponse {
  message: string
  otp_code?: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface CustomerProfile {
  customer_id: string
  full_name: string
  mobile_number: string
  email: string
  village: string
  role: string
}
