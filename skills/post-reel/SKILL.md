---
name: post-reel
description: Get a finished reel onto Instagram through a free route the user controls. Either make a ready-to-post folder (video, cover, caption, checklist) to upload or schedule in the Instagram app, or publish/schedule through the Meta Graph API with the user's own token. Use when the user says post, schedule, publish, upload or "put it on Instagram".
---

# post-reel: ready-to-post folder, or publish with your own token

`SK` = this skill's base directory. The CLI is `node "$SK/scripts/post.mjs"` (Node 18+ and ffprobe, nothing to install).
Never post without the user saying so in this conversation. Publishing is public and can't be fully undone.

## Route A: ready-to-post folder (default: free, no setup, works for everyone)
```bash
node "$SK/scripts/post.mjs" ready reels/<slug>/out [--at "2026-12-01 18:00"]
```
This makes `~/ReadyToPost/<date>_<slug>/` with `reel.mp4`, `cover.jpg`, `caption.txt` and `POST.md` (a checklist). It also checks the video against Instagram's specs (9:16, H.264/AAC, length, size, caption length, hashtag count) and lists anything to fix.
The user uploads it in the Instagram app and can schedule it there: "More options", then "Schedule this reel". Meta Business Suite on desktop also schedules for free. Use `--to <folder>` to put it somewhere else.

## Route B: publish through the Graph API (the user's own token)
Requirements, all free:
1. An Instagram **professional** account (Creator or Business). Switch in Instagram: Settings, then Account type and tools.
2. A Meta developer app (developers.facebook.com, then My Apps, then Create app) with the **Instagram API** product and "Instagram API with Instagram Login".
3. Under the app's Instagram settings, add the account and generate an access token with the `instagram_business_basic` and `instagram_business_content_publish` permissions. Tokens that start with `IG` use graph.instagram.com. Facebook-login tokens (start `EAA`) use graph.facebook.com. The script picks the host from the token.
4. Put them in a `.env` in the working folder (never in chat):
   `IG_ACCESS_TOKEN=...` and `IG_USER_ID=...`. If `IG_USER_ID` is unknown, run `check` and it prints it.

Then:
```bash
node "$SK/scripts/post.mjs" check                                  # token works? which account?
node "$SK/scripts/post.mjs" ready reels/<slug>/out                 # make the folder first
node "$SK/scripts/post.mjs" publish ~/ReadyToPost/<folder> --dry-run   # shows the 4 API calls, sends nothing
node "$SK/scripts/post.mjs" publish ~/ReadyToPost/<folder>         # posts now, writes PUBLISHED.json with the link
```
The upload goes straight from the computer (resumable upload), so the video doesn't need a public URL.

### Scheduling with the API
The Graph API can't schedule reels itself, so the script keeps a small queue and a cron job posts them on time:
```bash
node "$SK/scripts/post.mjs" schedule ~/ReadyToPost/<folder> --at "2026-12-01 18:00"
node "$SK/scripts/post.mjs" queue
```
`schedule` prints the one crontab line to add (`crontab -e`). It runs `run-due` every 15 minutes, and the computer has to be awake at that time. If that's a problem, Route A's in-app scheduler is simpler.

## Limits to tell the user
- Instagram limits how many posts an account can publish through the API each day (Meta's docs give the current number). Tokens expire. Long-lived tokens last about 60 days and can be refreshed.
- Trending sounds can't be added through the API. Post through the app (Route A) if they want one.
- Not handled here: TikTok and YouTube Shorts. The ready folder's mp4 and caption work for those apps too, uploaded by hand.

## Errors
- `code 190`: the token expired or is wrong. Make a new one.
- `code 10` or `200`: a permission is missing. Add `instagram_business_content_publish` and generate the token again.
- `status ERROR` while processing: usually the codec or size. Make the reel with make-reel (H.264/AAC, 1080x1920) and try again.
