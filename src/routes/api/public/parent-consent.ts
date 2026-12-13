import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
export const Route = createFileRoute("/api/public/parent-consent")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (request.headers.get("origin") !== new URL(request.url).origin)
          return Response.json({ message: "This request could not be verified." }, { status: 403 });
        try {
          const data = z
            .object({ token: z.string().regex(/^[a-f0-9]{64}$/), approve: z.boolean() })
            .parse(await request.json());
          const hash = Array.from(
            new Uint8Array(
              await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data.token)),
            ),
            (b) => b.toString(16).padStart(2, "0"),
          ).join("");
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: ok, error } = await supabaseAdmin.rpc("confirm_parent", {
            p_hash: hash,
            p_approve: data.approve,
          });
          if (error || !ok)
            return Response.json(
              { message: "This link has expired or has already been used." },
              { status: 400, headers: { "Cache-Control": "no-store" } },
            );
          return Response.json(
            {
              message: data.approve
                ? "Approval recorded. The learner can now continue."
                : "Your decision has been recorded. The learning account remains locked.",
            },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch {
          return Response.json({ message: "This link could not be verified." }, { status: 400 });
        }
      },
    },
  },
});
