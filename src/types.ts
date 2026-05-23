export interface Mail {
  id: number;
  source: string; // Sender email / name
  subject: string;
  message?: string; // Text content
  body?: string; // Sometimes body is used
  html?: string; // HTML content if present
  created_at: string | number; // Timestamp
  to?: string;
  headers?: Record<string, any>;
  is_read?: boolean;
}

export interface AddressRecord {
  address: string;
  jwt: string;
  address_id: number;
  createdAt: string;
}

export interface Settings {
  max_mails?: number;
  domains?: string[];
}
