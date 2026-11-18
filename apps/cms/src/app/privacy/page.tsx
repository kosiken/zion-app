import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Zion TCOG",
  description: "How Zion TCOG handles account information, trivia results, and information stored on your device.",
};

const email = "ziontcog@gmail.com";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:py-20" style={{ maxWidth: "48rem" }}>
      <header className="mb-10 border-b border-border pb-8">
        <p className="text-sm uppercase tracking-widest text-accent">Zion · The City of God</p>
        <h1 className="mt-4 font-display text-4xl text-primary">Privacy policy</h1>
        <p className="mt-4 text-sm text-secondary">Zion TCOG · Last updated 12 November 2026</p>
      </header>
      <article className="space-y-8 text-base leading-7 text-secondary [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-primary [&_a]:text-accent [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-3 [&_ul]:pl-6">
        <section>
          <h2>Who we are</h2>
          <p>Zion TCOG is the church app of Zion, The City of God. This policy explains how we handle information when you use our mobile app and its supporting website and services. For privacy questions, contact <a href={`mailto:${email}`}>{email}</a>.</p>
        </section>
        <section>
          <h2>Information we handle</h2>
          <ul>
            <li><strong>Account information:</strong> your email address, account identifier, display name, and authentication information. Firebase Authentication processes your password and sign-in requests to create and secure your account.</li>
            <li><strong>Trivia and leaderboard information:</strong> when you submit a trivia set, we process your answers, account identifier, display name, and profile-photo reference. We store attempts, scores, timestamps, best results, and leaderboard points. The leaderboard can show your name, score, rank, and an available online profile photo to other signed-in members.</li>
            <li><strong>Information on your device:</strong> your selected profile image, habit progress, devotional reading history, streaks, preferences, reminder settings, and cached content are stored locally. Selecting a photo does not upload the image file. A photo reference may accompany a trivia submission; only web photo addresses are retained for the leaderboard.</li>
            <li><strong>Technical information:</strong> our hosting and authentication providers may process IP addresses, request details, device or browser information, and operational logs to deliver, secure, and troubleshoot the service.</li>
            <li><strong>Support messages:</strong> if you contact us, we receive the information you include so we can respond.</li>
          </ul>
        </section>
        <section>
          <h2>How we use information</h2>
          <p>We use information to sign you in, provide church content, remember your preferences and progress, schedule reminders, score trivia, maintain leaderboards, respond to requests, and protect the service against misuse. The app does not include advertising or advertising-tracking tools.</p>
        </section>
        <section>
          <h2>Permissions and your choices</h2>
          <p>Photo-library access lets you choose a profile image. Notification permission lets the app display devotional, scripture, and personal reminders scheduled on your device. You can change these permissions in your device settings. You can edit your profile name and photo, adjust reminders, and choose whether to participate in trivia.</p>
        </section>
        <section>
          <h2>Service providers and sharing</h2>
          <p>We use Google Firebase for authentication and database storage, and Vercel to host the website and trivia-scoring service. These providers process information to operate their services, and processing may occur outside your country. See <a href="https://policies.google.com/privacy">Google’s privacy policy</a> and <a href="https://vercel.com/legal/privacy-policy">Vercel’s privacy policy</a>. Authorized church administrators can manage app content and access information needed to operate the service.</p>
          <p className="mt-3">We do not sell your personal information. Leaderboard information is visible to signed-in members as described above. We may disclose information when necessary to comply with law, protect people, or address fraud and security incidents.</p>
        </section>
        <section>
          <h2>External links and giving</h2>
          <p>The app links to services such as YouTube, Spotify, Apple Podcasts, Instagram, Google Meet, and event-registration pages. Those services handle information under their own policies when you open them. The app displays church bank details for giving; it does not collect card details or process bank transfers.</p>
        </section>
        <section id="delete-account">
          <h2>Retention and deletion requests</h2>
          <p>Online account information and stored trivia records currently remain stored until removed in response to a deletion request; automatic deletion after 14 days is not currently enabled. Local information remains on your device until you clear the app’s storage or uninstall it; device backup settings may affect retained copies. Signing out or uninstalling the app does not delete your online account or trivia records.</p>
          <p className="mt-3">You can delete your account at any time in the app: open your Profile and tap “Delete account.” This immediately deletes your authentication account, trivia attempts, saved results and leaderboard entries, and clears your data on that device.</p>
          <p className="mt-3">If you no longer have the app, you can request deletion of your Zion TCOG account and associated data by emailing <a href={`mailto:${email}?subject=Zion%20TCOG%20account%20deletion`}>{email}</a> from your registered email address with the subject “Zion TCOG account deletion.” You can also request deletion of particular data without closing your account. Please do not send your password. We may ask you to verify account ownership before acting on a request.</p>
          <p className="mt-3">A verified account-deletion request covers your authentication account, profile information held online, trivia attempts, saved results, and leaderboard entries. Limited records may need to be retained for legal or security purposes; we will explain any applicable exception when responding. Service-provider backups may remain for the provider’s backup-retention period.</p>
        </section>
        <section>
          <h2>Security</h2>
          <p>We use encrypted connections to our online services, authenticated access, and access controls for stored information. No storage or transmission method can guarantee absolute security. Keep your password private and protect access to your device.</p>
        </section>
        <section>
          <h2>Children and families</h2>
          <p>Parents and guardians should supervise children’s use of accounts and shared leaderboards. If you believe a child has provided personal information that should be removed, contact us at <a href={`mailto:${email}`}>{email}</a>.</p>
        </section>
        <section>
          <h2>Policy updates and contact</h2>
          <p>We will update this page when our practices change and revise the date above. For questions, corrections, or privacy requests, email <a href={`mailto:${email}`}>{email}</a>.</p>
        </section>
      </article>
    </main>
  );
}
