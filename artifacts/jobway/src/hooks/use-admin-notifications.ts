import { useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

interface NotificationEvent {
  type: "assessment_submitted" | "candidate_shortlisted" | "assessment_started" | "connected";
  candidateName?: string;
  detail?: string;
  timestamp?: string;
  meta?: Record<string, unknown>;
}

const ICONS: Record<string, string> = {
  assessment_submitted: "📝",
  candidate_shortlisted: "⭐",
  assessment_started: "▶️",
};

const TITLES: Record<string, string> = {
  assessment_submitted: "Assessment Submitted",
  candidate_shortlisted: "Candidate Shortlisted",
  assessment_started: "Assessment Started",
};

export function useAdminNotifications() {
  const { toast } = useToast();
  const esRef = useRef<EventSource | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;

    function connect() {
      if (!active) return;

      const base = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
      const url = `${base}/api/notifications/stream`;
      const es = new EventSource(url);
      esRef.current = es;

      es.onmessage = (e) => {
        if (!active) return;
        try {
          const event: NotificationEvent = JSON.parse(e.data);
          if (event.type === "connected") return;

          toast({
            title: `${ICONS[event.type] ?? "🔔"} ${TITLES[event.type] ?? "Notification"}`,
            description: event.candidateName
              ? `${event.candidateName} — ${event.detail}`
              : event.detail,
          });
        } catch {
        }
      };

      es.onerror = () => {
        es.close();
        esRef.current = null;
        if (active) {
          reconnectTimer.current = setTimeout(connect, 5_000);
        }
      };
    }

    connect();

    return () => {
      active = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      esRef.current?.close();
      esRef.current = null;
    };
  }, []);
}
