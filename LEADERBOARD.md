# Turning on the shared leaderboard

By default the leaderboard shows **your real points/streak** plus a few sample names, so it looks
right immediately. To make it **connect everyone using the app** (so the whole church competes on
one board and you can see the real top 2 for the monthly prize), do this free 5-minute setup.

## Step 1 — Create the sheet + script
1. Sign in as **ziontcog@gmail.com**, open https://sheets.new, name it **"Zion Leaderboard"**.
2. **Extensions ▸ Apps Script**. Delete the sample code.
3. Open **`leaderboard-apps-script.gs`** (in this project), copy all of it, paste it in, **Save**.

## Step 2 — Deploy as a Web App
1. **Deploy ▸ New deployment ▸** gear icon ▸ **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
3. **Deploy**, authorise, and **copy the Web app URL** (ends in `/exec`).

## Step 3 — Connect the app
Open **`src/config.js`** and paste the URL:
```js
export const LEADERBOARD = {
  endpoint: "https://script.google.com/macros/s/AKfy.../exec",
  prizeNote: "Top 2 each month receive a prize from Zion 🏆",
};
```
Save. Now every phone reports its score to the sheet and reads the real ranked list. The sample
names disappear automatically once real users show up.

### Picking the monthly winners
Open the "Zion Leaderboard" sheet any time — it lists everyone with their points and streak,
highest first. The top 2 are your prize winners. (Reset for a new month by clearing the points
column, or keep a copy first.)
