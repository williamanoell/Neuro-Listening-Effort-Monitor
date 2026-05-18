export interface Researcher {
  id: string;
  name: string;
  email: string;
  institution: string;
  role: ResearcherRole;
  avatar?: string;
  createdAt: Date;
}

export type ResearcherRole = 'admin' | 'researcher' | 'clinician' | 'student';

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  researcher: Researcher;
  expiresAt: Date;
}

export interface AppState {
  isRecording: boolean;
  currentSession: string | null;
  participant: string;
  condition: string;
  elapsedTime: number;
}
