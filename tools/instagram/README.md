# Instagram portfolio sync

Copies the studio's chosen Instagram posts and reels into the website's portfolio. Needs Node 22 or newer, no packages.

## For the studio: choosing what appears

A post appears on the site only if its caption has **`#web`** and **one event tag**:

| Event | Tags |
|---|---|
| Weddings | `#dasma` `#wedding` `#свадба` |
| Henna night | `#kanagjegje` `#henna` `#кна` |
| Engagements | `#fejesa` `#engagement` `#свршувачка` |
| Circumcision | `#syneti` `#synetia` `#сунет` |
| Love Story | `#lovestory` |
| Photoshoot | `#photoshooting` `#photoshoot` `#фотосесија` |
| Baby | `#baby` `#bebe` `#бебе` |
| Ramadan and events | `#ramadan` `#ramazan` `#рамазан` `#event` |

Example: `#web #dasma`. Remove `#web` (or delete the post) and it leaves the site at the next run.

Adding `#web` publishes the people in the photo on the website too. Get their consent first, and a parent's for any child.

Captions are never shown on the site. Up to 4 items are taken from a multi-photo post, and 40 in total, newest first.

## Connecting the account (once)

1. The Instagram account must be **Business** or **Creator**.
2. At developers.facebook.com, create an app of type **Business** and add the Instagram product.
3. Under **Instagram > API setup with Instagram business login**, add the studio's account and choose **Generate token**. The permission needed is `instagram_business_basic`. For an account you own or manage, Standard Access is enough.
4. Save the token, and nothing else, to a file named `.studio-box-instagram-token` in the home folder of the user that will run the sync.

The token is a password to the account. Never put it in the site folder, in a repository or in a chat.

## Running

```
node tools/instagram/sync.mjs --dry-run   # shows what would change, writes nothing
node tools/instagram/sync.mjs             # updates data/portfolio.json and assets/instagram/
node tools/instagram/sync.mjs --sample    # no account needed; dry run on invented posts
node --test tools/instagram/sync.test.mjs
```

Do the first real run with `--dry-run` and check that the number of items is what the studio expects.

Run it daily from cron or Windows Task Scheduler. The token lasts 60 days; the script renews it about weekly when it runs, so a job stopped for two months needs a new token. A token passed in `IG_ACCESS_TOKEN` is not renewed.

The job changes files in the site folder, so it must run where the site is served from, or be followed by your deploy step. Never upload `tools/` with the site.

## What it touches

- `data/portfolio.json`: entries marked `"source": "instagram"` are rewritten. All other entries, the hero and the covers are left alone.
- `assets/instagram/`: files the script downloaded. Unused ones are deleted.

After the first real sync, delete the hand-made portfolio entries that duplicate synced posts, and any empty `[REPLACE_ASSET]` entries you no longer want.

## Limits

- **Not yet run against a real account.** It follows Meta's documentation as read on 30 December 2026 and is tested on sample data only.
- **Captions:** Meta's reference marks `caption` as public but also describes it as Facebook-Login-only. If none come back, the script says so and, when items are already live, changes nothing. In that case the app must use Facebook Login instead.
- **Licensed music:** Instagram gives no video file for reels with copyrighted audio. They are skipped with a warning.
- **File sizes:** photos are used as Instagram sends them; there are no smaller thumbnail copies.
- If `apiVersion` in `config.json` is retired, raise it.
