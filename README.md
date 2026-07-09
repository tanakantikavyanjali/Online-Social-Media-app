# ConnectHub — Advanced Social Media Web App

A feature-rich social media web app built with plain HTML, CSS, and JavaScript. No backend or database setup required — everything runs and persists in the browser (localStorage), which makes it easy to demo and easy to push straight to GitHub.

## Features
- **Auth:** register/login with profile picture upload and bio
- **Posts:** create posts with text and/or an image, delete your own posts, hashtag highlighting (`#like #this`)
- **Engagement:** like/unlike posts, comment, delete your own comments
- **Profiles:** view any user's profile, post/follower/following counts, edit your own name/bio/avatar
- **Follow system:** follow/unfollow other users
- **Notifications:** get notified when someone likes, comments, or follows you, with an unread badge
- **Search / Explore:** search for people or posts by keyword
- **Dark mode:** toggle between light and dark themes (saved across visits)
- **Fully responsive** layout

## Tech Stack
HTML, CSS, JavaScript (vanilla — no frameworks, no build step, no dependencies)

## How to Run
Just open `index.html` in any browser. That's it.

### Try the social features
Since data is stored per-browser, open the app in two different browsers (or a normal window + an incognito/private window) and register two separate accounts to try following, liking, and commenting on each other's posts and see the notifications appear.

## Deploy a live link (optional, great for a resume)
1. Push this project to a GitHub repo
2. Go to the repo's **Settings → Pages**
3. Under "Branch", choose `main` and `/ (root)`, then Save
4. GitHub gives you a live URL like `https://YOUR_USERNAME.github.io/REPO_NAME/`

## Files
- `index.html` — page structure and layout for auth, feed, explore, notifications, and profile views
- `style.css` — styling, including dark mode theme variables and responsive layout
- `script.js` — all app logic: auth, posts, likes, comments, follow system, notifications, search, theming

## Notes
This is a front-end showcase project — data is stored per-browser via localStorage rather than a real server/database, so it's meant to demonstrate UI/UX, state management, and JavaScript DOM skills rather than serve as a production app.
