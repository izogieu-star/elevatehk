import { createFileRoute } from "@tanstack/react-router";
import { Shell, SectionTitle } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/privacy")({
  head: () => pageHead("Privacy & learning safety"),
  component: Privacy,
});
function Privacy() {
  return (
    <Shell active="Privacy">
      <SectionTitle
        eyebrow="A SAFE SPACE TO LEARN"
        title="Your words. Your privacy."
        description="A plain-language pilot notice. Version: December 2026."
      />
      <article className="panel privacy-copy">
        <p>
          This pilot is for Hong Kong secondary learners aged 12–18. We store account sign-in
          information, an age band, optional interests, a daily goal and the learning work you
          choose to save. We do not require your real name, school or full birth date. There are no
          advertisements or public leaderboards.
        </p>
        <h2>A parent’s okay comes first</h2>
        <p>
          Age-12 learners cannot use learning or games until parent approval is recorded. A parent
          email is stored privately for approval. The intended approval link requires an explicit
          decision and expires; receiving an email does not by itself prove someone is a guardian.
          Parent email sending remains unavailable until the app owner sets up a verified sender
          domain.
        </p>
        <h2>AI is a coach, not a shortcut</h2>
        <p>
          Writing text and the practice task are sent to Lovable’s AI service to provide feedback.
          Vocabulary personalization uses the word, its meaning and selected interests. Account and
          parent contact details are not included in those requests. Keep real names, contact
          details and sensitive information out of your writing. Feedback can be wrong and is not an
          official HKDSE score. There is no open-ended AI chat.
        </p>
        <h2>Your saved learning</h2>
        <p>
          Your account keeps vocabulary review schedules, writing drafts and feedback, game scores
          and activity rewards. Learning records are private to your account. Minutes are estimates
          for completed activities. Games are for fun; no intelligence, grade or brain-performance
          benefits are promised.
        </p>
        <h2>Control and deletion</h2>
        <p>
          Update interests and goals in Settings, or delete your account and its saved learning
          records there. Do not share your sign-in details. Service security and delivery logs may
          follow the connected services’ retention rules.
        </p>
        <h2>Before public launch</h2>
        <p>
          This notice is a pilot draft, not a legal assurance of compliance. The app owner must
          supply the data controller’s identity, privacy contact, retention schedule and final
          parent-facing policy, and obtain appropriate local privacy and educational review before a
          public child-user launch. No privacy contact has been supplied yet.
        </p>
      </article>
    </Shell>
  );
}
