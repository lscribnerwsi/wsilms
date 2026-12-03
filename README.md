# WSI Learning: Netlify setup

This folder is the deployable site. Training data (modules, edits, roles, people, assignments, learner progress and quiz scores) and uploaded screenshots/PDFs are saved to **Netlify Blobs**, Netlify's built-in storage. There is no database to create or connect.

## What's in here

- the top level – the pages people use (this is what Netlify publishes)
- `netlify/functions/data.mjs` – saves and loads training data
- `netlify/functions/files.mjs` – saves and serves uploaded images and files
- `netlify/functions/email.mjs` – sends overdue emails when someone clicks Remind
- `netlify/functions/overdue-reminders.mjs` – sends overdue emails automatically at the time and days set on the Overdue training template (default 9 a.m. Eastern, weekdays)
- `netlify/functions/new-week-emails.mjs` – emails learners when a new week of their learning path opens, at the time set on the New week template
- `netlify/functions/ai-draft.mjs` – drafts module lessons (and video scenes) from an SOP with AI
- `netlify/functions/tts.mjs` – natural Google voices for video lessons (optional)
- `netlify/functions/me.mjs`, `identity-signup.mjs` and `netlify/lib/auth.mjs` – Google sign-in checks
- `wsi-auth.js` – the Google sign-in screen and session
- `netlify.toml` – tells Netlify where everything is
- `package.json` – the libraries the functions need

## Google sign-in (Netlify Identity)

With Identity turned on, the site is the real version: everyone signs in with their WSI Google account (@wsitalent.com or @cjsearchgroup.com). Learners see only their own training, under their Google name. Admins, and branch managers on the app's branch manager list (matched by email), get the Manager & admin view. The server functions check the sign-in, so data, files and emails can't be reached without logging in. Without Identity (for example in the design preview) the site runs as the prototype.

1. **Identity → Registration → Configure:** set Registration to **Open** (the site itself turns away non-WSI accounts). Keep Google under External providers.
2. **Site configuration → Environment variables:** add `ADMIN_EMAILS` = the admins' emails, separated by commas (e.g. `katelyn.drummond@wsitalent.com, lindsey.scribner@wsitalent.com`). If it's not set, those two are the admins. Branch managers come from the branch manager list in the app (matched by email).
3. In Google Cloud (the OAuth client used for Netlify's Google provider), the **Authorized redirect URI** must be `https://identity.services.netlify.com/callback` (the exact address Google shows under "error details" if sign-in fails).
4. Deploy, open the site and click **Sign in with Google**.

Learner progress is saved under the person's work email. Put each person's real work email (the one they sign in with) in their People profile so their path and progress connect.

## Deploy (one time, about 15 minutes)

Drag-and-drop deploys don't run functions, so use GitHub:

1. Create a free GitHub account if you don't have one, and a new **private** repository (e.g. `wsi-learning`).
2. Upload the **contents** of this folder to it (GitHub → Add file → Upload files). `netlify.toml` must be at the top level of the repo.
3. In Netlify: **Add new site → Import an existing project → GitHub**, pick the repo. Netlify reads `netlify.toml`; leave the build settings as they appear and click **Deploy**.
4. Open the site URL. The top bar should say **"progress saved to WSI"** in the learner view. If it says "saved in this browser", the functions didn't deploy; check **Site → Logs → Functions**.

After that, any change pushed to GitHub redeploys automatically.

## Check it's saving

1. Manager & admin view → **Continue as** the training manager → Modules → Edit a module → change a title → Save changes.
2. Open the site in a different browser or computer. The change should be there.
3. In Netlify: **Site → Blobs** shows the `wsi-data` and `wsi-files` stores.

## Turn on email (sends as training@wsitalent.com)

Emails show **From: WSI Training <training@wsitalent.com>** and replies go to that group. Because training@ is a Google Group (it can't sign in), the site signs in as a real WSI account and sends *as* the group.

1. **Pick the sending account** (e.g. Katelyn's). It must be a member of the training@ group.
2. In that account's Gmail: **Settings → See all settings → Accounts → Send mail as → Add another email address**. Name `WSI Training`, address `training@wsitalent.com`, Next. Google emails a code to the group; enter it to verify.
3. On the same account: turn on **2-Step Verification**, then create an **app password** (Google Account → Security → App passwords). If that option is missing, your Workspace admin needs to allow app passwords.
4. In Netlify → **Site configuration → Environment variables**, add:
   - `GMAIL_USER` = the sending account (e.g. `katelyn.drummond@wsitalent.com`)
   - `GMAIL_APP_PASSWORD` = the 16-character app password (no spaces)
   - `EMAIL_FROM_ADDRESS` = `training@wsitalent.com`
5. **Deploys → Trigger deploy**. Test by sending a custom email template to yourself (Admin → Emails).

Each template in Admin → Emails sets the From name, Cc and Bcc, and the automatic ones set their time and days. Emails only go to WSI addresses. If IT would rather not use an app password, the email functions can switch to a Google Workspace service account or an email service such as SendGrid.

## Turn on AI drafting (optional)

1. Create an API key at console.anthropic.com and add a payment method. A module draft typically costs a few cents.
2. In Netlify environment variables, add `ANTHROPIC_API_KEY`. Optionally set `ANTHROPIC_MODEL` (default `claude-haiku-4-5`, which is fast; a Sonnet model writes better drafts but can take longer).
3. Redeploy. In Add module, tick **Draft lessons with AI**, then paste the SOP text or attach a PDF under 4 MB.

## Turn on natural voices for videos (optional)

Video lessons can use Google's natural "Chirp 3: HD" voices (30 voices) instead of the robotic browser voices. The first 1 million characters each month are free (roughly 370 three-minute videos). Each line is generated once and saved, so learners replaying a video cost nothing extra.

1. Go to **console.cloud.google.com** and sign in with a WSI Google account. Create a project (e.g. `WSI Learning`).
2. **Billing → Link a billing account** (Google asks for a card even when you stay in the free tier). Optional but recommended: **Billing → Budgets & alerts → Create budget** of $5 so you're emailed if usage ever costs money.
3. **APIs & Services → Library**, search **Cloud Text-to-Speech API**, click **Enable**.
4. **APIs & Services → Credentials → Create credentials → API key**. Click the new key → **API restrictions → Restrict key → Cloud Text-to-Speech API** → Save.
5. In Netlify: **Site configuration → Environment variables**, add `GOOGLE_TTS_API_KEY` = the key. Then **Deploys → Trigger deploy**.
6. In a video lesson's editor, open **Voice**, pick a voice marked "natural" and click **Hear this voice**.

Until the key is added, videos fall back to browser voices automatically. `netlify/functions/tts.mjs` makes the voices and saves them in the `wsi-tts` Blobs store.

## Before real use

- **Sample data:** open `wsi-store.js` and change `var SAMPLE_DATA = true;` to `false` to start without the sample people and assignments.
- **Completions:** learners no longer press "Send to WSI". Completions show on the Dashboard as soon as the last lesson is finished.
- **Sign-in:** see "Google sign-in" above. Sample people and assignments are now off by default for new data; remove any sample people already saved under People.

## Limits to know

- Uploaded images, PDFs and videos: **5.5 MB per file** (a Netlify function limit). Use YouTube (unlisted), Vimeo or Google Drive links for longer videos.
- Saves are "last one wins". If two admins edit the same module at the same moment, the later save overwrites the earlier one.
- Learner progress is matched to people in the People list by work email (name as a fallback).

## New in this version (v2026.12.03-r5)

- **WSI University** look: campus sign-in page with the WSI offices, Scout in a graduation cap, varsity lettering, folder tabs.
- **Matching by work email:** People has a Work email field; sign-ins connect by email. People already in People skip the name step. Unknown sign-ins appear under Dashboard → New sign-ins.
- **Learners see only their assigned modules**, plus an **Optional trainings** section and "Browse all modules".
- **Modules table:** search, Last published column, click a module name to preview the live version.
- **Emails:** each template has its own From name, Cc, Bcc; the automatic ones (Overdue, New week) have editable time, days and repeat/lead time. The scheduled functions now run hourly and send at the chosen time (Eastern).
- **Admin → Dropdown lists:** add, rename and remove module categories, branches and job titles. Renaming updates everything that uses it.
- **Segments** (Modules → Segments): reusable blocks of trainings. Editing a segment updates every path that uses it; "Change for this path only" makes a path-specific copy.
- **SOP Library** search also finds training modules (those offered as optional training).
- **Full screen** for modules and Scout/animated videos. The "AI voice" tag was removed.
- Fixes: empty modules no longer crash the learner page; progress records with missing fields load safely.

## Earlier in v2026.12

- **Google sign-in:** real accounts instead of the prototype "Continue as" picker; learners see only their own training; admins from `ADMIN_EMAILS`.

- **Natural voices for videos** (Google Chirp 3: HD, 30 voices) with a **Hear this voice** button; Scout's mouth follows the real audio. See "Turn on natural voices" above.
- **AI drafting no longer times out:** modules are drafted as a short plan, then each lesson separately.

- **Video lessons** (module editor → Add video): choose **Scout narrates** or **Animated graphics**, edit each scene (layout, on-screen text, narration, image, animation), preview it, or let AI draft the scenes from the module or an SOP. Narration uses each learner's browser voices; captions are built in. `wsi-video.js` is the player.
- **Navigation:** top tabs are Dashboard · People · Modules · SOP Library · Ninjio · Admin, each with a side menu. Assignments sits under Dashboard; Surveys, Emails, Archive and Training Schedules sit under Admin.
- **SOP Library** with Scout the search pup: everyone can search and read SOPs; training managers and admins add, upload and organize them.
- **Learning path folders** (Staffing → Front Office Administrators, Staffing Coordinators, Account Managers) with add / rename / delete.
- **Shared first weeks:** set a path to "Start after" another (e.g. Staffing Week 1); its own weeks follow.
- **Drag and drop** trainings within a week or between weeks.
- **New-week emails:** learners get the "New week unlocked" template the morning a week opens (weeks 2+, follows the automatic-email switch).
- Removed: auto-assign, the "needs review" banner, "Send completion to WSI" and the Avg score column under People.

## Earlier

- **Reports** tab combines Insights and Progress & scores, plus Recertification and Surveys & touchpoints.
- **Ninjio** tab: upload the monthly Advanced Training Report (.xlsx). It reads the "User Performance" sheet, groups people by branch from the department column, and lets you review and send one email per branch manager.
- **Emails** tab: edit all seven email templates.
- **Branch manager accounts** in "Continue as": each sees only their branch. People must have their branch set in their profile.
- **Recertification**: in a module's settings, set "Recertify every N months" and optionally auto-reassign.
- **Recurring trainings** (Assignments tab): assign a module to a group every month, quarter, 6 months or year.
- **Survey form** and **Outside training link** lesson types. The New Hire Survey and 45-Day Touchpoint modules show a sample survey until you paste the Google Form link in the module editor.
- **Upload auto-check**: set an example screenshot on an upload question. `netlify/functions/check-upload.mjs` uses the same ANTHROPIC_API_KEY. Unclear uploads are emailed to Katelyn.
- Email now also allows @cjsearchgroup.com addresses.
