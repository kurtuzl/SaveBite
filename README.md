<p align="center">
  <img src=".github/cover.jpg" alt="SaveBite: waste less, share more" width="100%">
</p>

# SaveBite

A mobile app that helps you use food before it expires and share the food you cannot finish.

<p>
  <img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native">
  <img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo">
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android">
  <img src="https://img.shields.io/badge/iOS-000000?style=for-the-badge&logo=apple&logoColor=white" alt="iOS">
</p>

## About

SaveBite is a group project we made for our class.

At home, food often goes to waste because we forget what is in the fridge until it spoils. At the same time, some families nearby could have used that food. We wanted to make an app that helps with both problems.

SaveBite keeps a list of your food and its expiry dates, and it reminds you before anything goes bad. When an item is close to expiring, the app suggests recipes that use it, starting with the food that expires first. If you know you cannot finish it, you can share it with your community in one tap. Others can then reserve it and pick it up for free.

The app also shows your impact: how many items you saved, how many you shared, and how much money you saved. We hope that seeing these numbers encourages people to waste less.

The pantry works offline because everything is saved on the phone. Food sharing can stay on one phone for demos, or connect to Supabase so different phones see the same posts.

**Course:** M096-ITWM106 · **Team:** Alpuerto · Pabellosa · Padolina

## Features

- **Pantry tracking:** add food with its quantity, price, expiry date, and photo. Search and filter your items by category or expiry.
- **Expiry reminders:** get a phone notification before food expires.
- **Recipe ideas:** see recipes for the items that expire first, and search for any recipe by name.
- **Food sharing:** post extra food for the community. Others can reserve it and confirm the pickup.
- **Impact summary:** see how many items you saved and shared, and how much money you saved.
- **Accounts:** register, log in, and edit your profile. Passwords are stored as salted hashes.
- **Works offline:** the pantry works without internet. Only recipes need a connection.

## Tech Stack

| Part | Tools |
|---|---|
| Framework | React Native with Expo |
| Navigation | Expo Router |
| Local database | SQLite (`expo-sqlite`) |
| Cloud database (optional) | Supabase |
| Recipes | TheMealDB API |
| Notifications | `expo-notifications` |
| Camera and photos | `expo-image-picker` |

## Getting Started

### Requirements

- Node.js 20 or newer
- The **Expo Go** app on your phone (it must support Expo SDK 58)

### Setup

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). Your phone and computer must be on the same Wi-Fi network. If they cannot connect, run `npx expo start --tunnel`.

### Try it out

1. Tap **Create an account** and register.
2. Add a few food items with different expiry dates.
3. Open an item and try **I used it**, **Share with community**, and **Find recipes**.
4. To test sharing on one phone, log out, register a second account, and reserve the first user's post.

## Optional: Cloud Sharing with Supabase

By default, the app runs in **local mode**: everything is saved on the phone. To let different phones see the same shared food posts:

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run the contents of [`supabase/schema.sql`](supabase/schema.sql).
3. In **Project Settings > API**, copy the **Project URL** and the **anon public key**.
4. Paste them into [`src/config.js`](src/config.js), then restart the app.

> This is a school project. It uses the public key with open access rules, and the app checks who owns each post. A real product would need Supabase Auth and stricter security rules.

## Project Structure

| Folder or file | Purpose |
|---|---|
| `src/app/` | Screens: login, home, pantry, sharing, recipes, and profile |
| `src/components/` | Buttons, cards, and date and photo pickers |
| `src/context/AuthContext.js` | Register, log in, log out, and profile |
| `src/lib/` | Database, pantry, sharing, recipes, and reminders |
| `src/config.js` | Supabase keys, currency, and settings |
| `supabase/schema.sql` | Cloud database setup (optional) |

## Database

- `users`: account details and password hash
- `pantry_items`: food items, expiry dates, and status (active, used, shared, or wasted)
- `shared_posts`: shared food, pickup details, and status (available, reserved, or completed)
- `settings`: the logged-in session
