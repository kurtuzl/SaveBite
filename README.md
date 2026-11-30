# 🌱 SaveBite: Waste Less, Share More

SaveBite is a cross-platform mobile app (Android & iOS) built with **React Native + Expo**. It fights household food waste:

1. **Track** the food you buy and its expiry date (stored in **SQLite** on the phone).
2. **Get reminded** before food expires (local push notifications).
3. **Cook it**: get recipe ideas for the items expiring soonest (**TheMealDB web API**).
4. **Share it**: post food you can't finish so neighbors can reserve and pick it up for free (**SQLite** or **Supabase cloud database**).
5. **See your impact**: items saved, items shared, money saved, and save rate.

## The problem

- About **one-third of all food produced is lost or wasted** (UN FAO), and much of it is in households.
- People forget what is in the fridge until it spoils, and have no easy way to give extra food away before it goes bad.
- Meanwhile many families struggle with rising food prices.

## Our solution

SaveBite links **tracking**, **reminding**, **cooking** and **sharing** in one app. When an item is about to expire, you can cook it with a suggested recipe or share it with the community in one tap, so it gets eaten instead of thrown away.

---

## ✅ CRUD operations

| Module | Create | Read | Update | Delete | Storage |
|---|---|---|---|---|---|
| **Users** | Register | Login / profile | Edit profile, change password | Delete account | SQLite |
| **Pantry items** | Add food item | List, search, filter by expiry or category, details | Edit item; mark used / wasted / shared; restore | Delete item | SQLite |
| **Shared food posts** | Post food (or share a pantry item) | Community feed, search, my posts, my reservations | Edit post; reserve; cancel; confirm pickup | Delete post | SQLite (local) or Supabase (cloud API) |
| **Recipes** | – | Recipes by ingredient or name, recipe details | – | – | TheMealDB REST API |

---

## 🚀 How to run

### Requirements
- [Node.js](https://nodejs.org) 20 or newer
- The **Expo Go** app on your phone ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779)). It must support **Expo SDK 58**.

### Steps
```bash
cd SaveBite
npm install
npx expo start
```
Scan the QR code with Expo Go (Android) or the Camera app (iOS). Your phone and computer must be on the **same Wi-Fi**. If they can't connect, run `npx expo start --tunnel`.

Other options:
- `npx expo start --web`: run in a browser (no notifications or camera)
- `npx expo start --android`: run on an Android emulator

### First use
1. Tap **Create an account** and register.
2. Add a few food items with different expiry dates (use the quick chips: *Today*, *+3 days*, …).
3. Open an item and try **I used it**, **Share with community**, **Find recipes**, **Edit**, **Delete**.
4. To demo sharing between two people in **Local mode**, log out, register a second account on the same phone, and reserve the first user's post.

---

## ☁️ Optional: cloud sharing with Supabase (multi-phone)

By default the app runs in **Local mode**: everything is stored in SQLite on the phone, with no setup and no internet needed (except for recipes).

To let **different phones see the same community feed**:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates the `shared_posts` table and a `food-images` storage bucket.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon public key**.
4. Paste them into [`src/config.js`](src/config.js):
   ```js
   export const SUPABASE_URL = 'https://xxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJhbGciOi...';
   ```
5. Restart the app. The Home screen now says **"Connected to community cloud"**.

> Note: this school-project version uses the public *anon* key with open policies, and the app itself checks post ownership. A production app would use Supabase Auth plus stricter row-level-security policies.

---

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Framework | React Native 0.88 + Expo SDK 58 |
| Navigation | Expo Router (file-based routes, tabs + stack) |
| Local database | `expo-sqlite` |
| Cloud database / API | Supabase (PostgreSQL + REST + Storage) via `@supabase/supabase-js` |
| Web service | TheMealDB public REST API |
| Notifications | `expo-notifications` (local, scheduled) |
| Camera / gallery | `expo-image-picker` |
| Security | `expo-crypto` (salted SHA-256 password hashes) |
| Date picker | `@react-native-community/datetimepicker` |

## 📁 Project structure

```
SaveBite/
├── app.json                  App name, icons, permissions, plugins
├── supabase/schema.sql       Cloud database schema (optional)
└── src/
    ├── config.js             Supabase keys, currency, settings
    ├── theme.js              Colors, spacing, categories, units
    ├── context/
    │   └── AuthContext.js    Register / login / logout / profile (SQLite)
    ├── lib/
    │   ├── db.js             SQLite tables and migrations
    │   ├── pantry.js         Pantry CRUD + statistics
    │   ├── share.js          Shared posts CRUD (SQLite or Supabase)
    │   ├── supabase.js       Supabase client
    │   ├── recipes.js        TheMealDB API calls
    │   ├── notifications.js  Expiry reminders
    │   ├── dates.js          Date helpers, expiry status
    │   └── nav.js            Navigation helper
    ├── components/           Reusable UI (buttons, inputs, cards, date and photo pickers)
    └── app/                  Screens (Expo Router: each file is a screen)
        ├── _layout.js        Opens the database, provides login state
        ├── (auth)/           login.js, register.js
        └── (app)/            Logged-in area
            ├── (tabs)/       index (Home), pantry, share, recipes, profile
            ├── item/[id].js  Item details
            ├── item-form.js  Add / edit item
            ├── post/[id].js  Post details (reserve, pickup, delete)
            ├── post-form.js  Add / edit post
            ├── my-posts.js   My posts & reservations
            ├── recipe/[id].js
            └── edit-profile.js
```

## 🗄️ Database tables (SQLite)

- **users**: id, uid, name, email, password_hash, salt, location, phone, created_at
- **pantry_items**: id, user_id, name, category, quantity, unit, price, expiry_date, image_uri, notes, status (`active` / `used` / `shared` / `wasted`), notification_id, timestamps
- **shared_posts**: id, owner_uid, owner_name, title, description, category, quantity, expiry_date, pickup_location, contact, image_uri, status (`available` / `reserved` / `completed`), claimed_by_uid, claimed_by_name, pantry_item_id, timestamps
- **settings**: key/value (stores the logged-in session)

## 💡 What makes it innovative

- **Expiry-aware sharing**: one tap turns an expiring pantry item into a community post, pre-filled with its details.
- **"Cook what expires"**: recipe suggestions are ordered by what expires first, and each recipe shows which ingredients you already have.
- **Impact dashboard**: makes saving food visible and motivating (items saved, money saved, save rate).
- **Offline-first**: the pantry works without internet, and cloud sharing is optional.

## 🛠️ Useful commands

```bash
npx expo start          # start the app
npx expo start --clear  # start with a cleared cache (fixes most odd errors)
npx expo lint           # check code quality
npx expo-doctor         # check dependencies
```

## 📦 Building an installable APK (optional)

```bash
npm install -g eas-cli
eas login
eas build:configure          # creates eas.json
eas build -p android --profile preview   # builds an .apk you can install on any Android phone
```
