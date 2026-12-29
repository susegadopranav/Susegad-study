# the susegad study

A no-build quiz for friends. The complete archive contains a Site folder, private Import.sql, instructor Review.md and Tests.md. **Publish only the contents of Site.** The separate Pages ZIP contains exactly those public files. Keep the original archive offline. Do not drag the whole archive into GitHub. The ignore file only helps Git users.

## Folder map

    Site/
      index.html
      .nojekyll
      .gitignore
      README.md
      css/styles.css
      js/app.js
      js/quiz.js
      js/leaderboard.js
      js/dashboard.js
      js/supabase-config.js
      data/questions.json
      database/schema.sql
      vendor/supabase.js
      vendor/LICENSE

## First deployment

1. Sign into [Supabase](https://supabase.com/dashboard). Create a free organisation and new project. Choose a nearby region, save the database password privately and wait for provisioning. Use a fresh project for this game.
2. Open SQL Editor → New query. Open Site/database/schema.sql in a text editor, copy everything into the query and click Run once. Expect a success message. It creates a private game schema, two callable functions and one public refresh signal table. Leave game outside the exposed API schemas.
3. In Authentication → Sign In / Providers, enable anonymous sign-ins and save. These users receive individual IDs without email. See [anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous).
4. In Database → Publications, open supabase_realtime and verify public.pulse is enabled. The script adds it automatically. Keep the other game tables private. A new signal causes visible ranking screens to fetch fresh totals. A 30-second refresh also covers dropped signals and calendar boundaries. See [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).
5. In a second SQL Editor query, paste and run **Import.sql** from beside the Site folder once. Verify with `select count(*),min(q),max(q) from game.bank;` expecting 1833, 13001, 20264. Public prompts load automatically from data/questions.json. The private import contains zero-based answer positions, explanations and review flags.
6. In the project Connect panel copy the project URL. Under Settings → API Keys copy the publishable key (sb_publishable_…) or the legacy anon key. Never use a secret key, service_role or database password. See [API keys](https://supabase.com/docs/guides/api/api-keys).
7. Open js/supabase-config.js in the folder you will publish. Paste the URL between the first pair of quotes and the public key between the second pair. Save as plain text with the .js extension. Those are the only configuration values.
8. Create an empty public GitHub repository, for example susegad-study. In its Quick setup section select the upload files link. Drag in the **contents** of Site, including the subfolders. Check that index.html is at the top and Import.sql and Review.md are absent. Use GitHub Desktop if hidden files are skipped, or add .nojekyll using Add file → Create new file. Commit to main. Confirm you have permission to share the study material publicly.
9. Go to Settings → Pages → Build and deployment. Choose Deploy from a branch, main and /(root), then Save. See [GitHub Pages publishing](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
10. Wait for the Pages deployment to succeed in Actions. Open Visit site from Settings → Pages. The usual address is https://YOUR-USER.github.io/susegad-study/ with your account and repository names. Share that link. Opening index.html directly from disk can block JSON loading.
11. On phone A create a player, open Rankings and leave it visible. On computer B use the same display name with a different avatar and choose Paper 13 and answer Q1 with 7. A should see two distinct entries and B should gain 100 XP without reloading. Confirm the update arrives before the polling interval. Switch periods, reload B and choose Paper 13 and resume at Q2. Complete a level and replay it to check XP stays fixed. If no update arrives check the publication, project URL, browser network errors and whether the project is paused.

12. For future editions, copy the project and use a fresh Supabase project. Keep each paper numbered consecutively from question 1. A question ID is 1000 times the paper number plus the local number. Paper 20 means 20A. Use up to 999 questions per subject. Each public JSON record includes paper, subject, number, level, topic, difficulty, question, options and review. Use groups of ten per paper. In Import.sql add a corresponding tuple such as (21001,'{2}','Explanation.',false) for a third-option answer. Positions start at zero. Use an empty array '{}' for an unscored card with review set to true. Separate tuples with commas and use one final semicolon. Update subject counts in app.js. Keep both files in sync.

## Moving from the single-subject edition

Use a new Supabase project with this schema and the matching import. Do not run the setup over the old tables. Replace the published files as a set and configure the new URL and publishable key. Back up the old repository and configuration first. The old game and its scores do not carry over. The archive contains no account credentials.

## Playing

Choose a subject, then a level. Every paper starts at Level 1. Use Subjects to switch between papers. Each has its own campaign, vault, training, boss and achievements. Mixed Practice chooses ten scored cards across unlocked pools. Ultimate Boss opens after all 186 levels. A correct campaign answer earns 100 XP. Streaks of 3, 5 and 10 earn 50, 100 and 250 once each per level. Ten correct earns 200 more. Review cards count toward completion and award no XP. They preserve streaks and are excluded from accuracy. Levels containing them cannot reach ten correct. Practice affects mastery and mistakes only.

Rankings support combined and individual subjects. Global level is the number of completed levels plus one, capped at 186. The board uses UTC days and Monday weeks for XP, with lifetime accuracy and completed levels breaking ties. Anonymous accounts remain linked to one browser. Clearing storage or starting over can lose access. Use public nicknames. A second device has a different identity.

Private tables have RLS enabled and no client access. Server functions validate order and calculate points. Players can still learn answers in practice, compare notes or create accounts. This is designed for friendly groups. Monitor Supabase quotas as histories grow. The bundled Supabase JS client is 2.121.0. Its license is in vendor.

The subject names follow the [ICMAI curriculum](https://www.icmai.in/ClntStudents/CourseCurriculum/3). The MCQs come from the eight supplied PDFs. The separate old GST game has been removed. Paper 19 includes its own indirect tax questions. Use the bank for study only. The printed keys have not been independently certified against current law.
