# toldstories.com.au

The public static site. Everything in `site/` is what's served at toldstories.com.au.

**Deploying:** push to `main`. GitHub Actions (`.github/workflows/deploy.yml`) uploads `site/`
to the existing Cloudflare Pages project `toldstories` as a production deployment.
Custom domains are attached to that project, so nothing else changes.

**Rollback:** Cloudflare dashboard → Workers & Pages → toldstories → Deployments → pick an
earlier one → "Rollback to this deployment". Or `git revert` and push.

This repo is public: only commit files that are already public on the live site.
No tokens, keys, chapters, transcripts or interview notes.
