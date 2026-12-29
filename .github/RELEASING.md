# Releasing to the App Store

The **App Store release** workflow checks the code and backend, builds on EAS,
uploads to App Store Connect and, if you choose, submits for App Review.
Approved versions wait for you to press **Release** in App Store Connect.

## One-time setup

1. **Store signing credentials on EAS.** The workflow can't answer Apple's
   sign-in prompts. If EAS has never made a production build, run this once and
   let it create them:

   ```bash
   cd GameShowcase && npx eas-cli@latest build -p ios --profile production
   ```

2. **Create an App Store Connect API key.** App Store Connect → Users and
   Access → Integrations → App Store Connect API → Team Keys. Give it the
   **App Manager** role. The `.p8` file can only be downloaded once.

3. **Create an Expo access token.** expo.dev → Account settings → Access tokens.

4. **Add the secrets.** GitHub → Settings → Secrets and variables → Actions:

   | Secret | Value |
   |---|---|
   | `EXPO_TOKEN` | The Expo access token |
   | `ASC_KEY_ID` | The API key's Key ID |
   | `ASC_ISSUER_ID` | The Issuer ID shown above the list of keys |
   | `ASC_KEY_P8` | The full contents of the `.p8` file, including the BEGIN and END lines |

## Each release

1. Raise `version` in `GameShowcase/app.json` if that version is already live.
   EAS raises the build number itself.
2. Update the screenshots in App Store Connect if the app looks different. The
   workflow leaves everything except the What's New text alone.
3. GitHub → Actions → **App Store release** → **Run workflow**.
   - **Upload only** stops at TestFlight. Use it for the first run.
   - **Upload and submit for review** also needs the What's New text, and only
     runs from `main`.

The What's New text is used for every language. Apple doesn't accept it for an
app's first ever version, so it's skipped then.

## If it fails

- **Submit for review** failed after a good upload: use **Re-run failed jobs**.
  It submits the same build without making a new one.
- **Supabase isn't responding**: the project is probably paused. Restore it in
  the Supabase dashboard. App Review can't sign in without it.
