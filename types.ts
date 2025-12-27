export interface AuditScenario {
  id: string;
  title: string;
  industry: string;
  findings: AuditFinding[];
  timestamp: string;
}

export interface AuditFinding {
  id: string;
  type: 'Major' | 'Minor' | 'Observation';
  clause: string;
  description: string;
  riskLevel: 'High' | 'Medium' | 'Low';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  HOLODECK = 'HOLODECK',
  TRANSLATOR = 'TRANSLATOR',
  SUBSPACE = 'SUBSPACE',
  NOTE_KEEPER = 'NOTE_KEEPER'
}

export enum GeminiModel {
  FLASH = 'gemini-3-flash-preview',
  PRO = 'gemini-3-pro-preview'
}

export interface FileAttachment {
  name: string;
  type: string;
  data: string; // Base64
  text?: string; // Extracted text if available/applicable
}

export const MOCK_SCENARIO: AuditScenario = {
  id: 'SIM-90210',
  title: 'Cybernetics Implant Facility Alpha',
  industry: 'Active Implantable Medical Devices',
  timestamp: new Date().toISOString(),
  findings: [
    {
      id: 'F-001',
      type: 'Major',
      clause: 'ISO 13485:2016 7.5.6',
      description: 'Validation of processes for production and service provision - Sterilization records missing for batch X-99.',
      riskLevel: 'High'
    }
  ]
};