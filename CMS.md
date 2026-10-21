# Trivia CMS setup

The CMS in `apps/cms` is a static React/Vite site hosted by Firebase Hosting. It reads and writes the `triviaQuestions` Firestore collection directly through the Firebase Web SDK. It does not need a server or a Vercel account.

## Connect Firebase

1. In the **same Firebase project** used by the mobile app, create a Firebase Web app. Copy its web config values into `apps/cms/.env.local`, using `apps/cms/.env.example` as the template. These Firebase identifiers are public app configuration; Firestore Security Rules control access.
2. Enable **Email/Password** in Firebase Authentication and create a Cloud Firestore database.
3. Review `firestore.rules` against any other collections already in your project. It currently defines only trivia access and denies other client Firestore access. Deploy it with `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID` after that review.
4. Sign in to the CMS with a Firebase Auth account. The page will display that account's UID. In the Firebase Console, create a document at `triviaEditors/THAT_UID` with a Boolean field `enabled: true`. Only a Firebase project administrator can add editor documents; app clients are denied writes to this collection. Sign out and back in, or refresh, to pick up access.

The CMS shows all questions to editors. Signed-in app members can read only published questions. The CMS validates four distinct options, an answer index, and a scripture reference before saving; Firestore rules also validate the stored shape. Review the content itself before publication.

## Import the existing bank

Use **Import starter bank** in the CMS. This imports the 39 bundled questions with stable `starter-001` style IDs as *unpublished drafts*. Existing starter IDs are left unchanged, so importing again does not overwrite edits. Review references and difficulty, then publish at least ten questions for the mobile game to use Firestore. Until then, the game uses its bundled question bank.

## Run and deploy

```bash
npm install
npm run cms
npm run cms:build
npx firebase-tools deploy --only hosting --project YOUR_PROJECT_ID
```

The root `firebase.json` points Hosting at `apps/cms/dist`. Configure the CMS environment values before building. Hosting serves the built site; it does not receive or need a Firebase Admin SDK key. Do not put a service-account JSON or a private API token in any `VITE_` variable.

The mobile app still needs its native Firebase configuration files in `apps/mobile/`. CMS web configuration does not replace them.
