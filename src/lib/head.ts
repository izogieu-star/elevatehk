export const pageHead = (
  title: string,
  description = "English confidence, one small quest at a time. Vocabulary, writing and playful challenges for Hong Kong secondary learners.",
) => ({
  meta: [
    { title: `${title} · WordQuest HK` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · WordQuest HK` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
