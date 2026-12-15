import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/quest/home";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Elevate · Your next chapter" },
      {
        name: "description",
        content:
          "Build English confidence, one small quest at a time. Vocabulary, writing and playful challenges for Hong Kong primary and secondary learners.",
      },
      { property: "og:title", content: "Elevate · Your next chapter" },
      { property: "og:description", content: "A little English practice. A world of possibility." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <Home />,
});
