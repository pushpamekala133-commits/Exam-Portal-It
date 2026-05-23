import type { Response } from "express";

export interface NotificationEvent {
  type: "assessment_submitted" | "candidate_shortlisted" | "assessment_started";
  candidateName: string;
  detail: string;
  timestamp: string;
  meta?: Record<string, unknown>;
}

const clients = new Set<Response>();

export function addClient(res: Response): void {
  clients.add(res);
}

export function removeClient(res: Response): void {
  clients.delete(res);
}

export function broadcast(event: NotificationEvent): void {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of clients) {
    try {
      client.write(payload);
    } catch {
      clients.delete(client);
    }
  }
}
