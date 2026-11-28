import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/realtime-session")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { issueRealtimeCredential } = await import("@/lib/realtime-credential.server");
        return issueRealtimeCredential(request, process.env["OPENAI_API_KEY"]);
      },
    },
  },
});
