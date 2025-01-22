export interface Driver {
  id: string;
  name: string;
  carNumber: number | null;
}

export interface RaceSession {
  id: string;
  status: 'upcoming' | 'current' | 'completed';
  drivers: Driver[];
  startTime?: Date;
  createdAt: Date;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
}