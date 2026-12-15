export const pageHead = (
  title: string,
  description = "English confidence, one small quest at a time. Vocabulary, writing and playful challenges for Hong Kong primary and secondary learners.",
) => ({
  meta: [
    { title: `${title} · Elevate` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Elevate` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
