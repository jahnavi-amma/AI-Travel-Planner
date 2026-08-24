# AI Travel Planerr ✈️

A full-stack, mobile-first AI travel companion built with React, Vite, Tailwind CSS, Node.js + Express, and Prisma + SQLite.

## 🚀 Key Features

1. **AI Itinerary Generator**: Input destination, duration, budget tier (Budget, Mid Range, Luxury), and interests checklist to instantly compile a tailored, structured day-by-day plan.
2. **Dynamic Timeline Customization**: Toggle accordions to add custom activities, delete plans, or delete entire days (automatically shifting subsequent day indices down and recalculating estimates).
3. **AI-Guided Regeneration**: Pass custom prompt instructions (e.g. *"make Day 3 more relaxed"*) to regenerate specific days.
4. **Curated Hotels**: Explores recommended stays grouped under three distinct tabs: **Budget**, **Mid Range**, and **Luxury**.
5. **Interactive Packing List**: Auto-generates checklists based on destination climate weather and interests, with checklist checkmarks persisted in the SQLite database.
6. **Real-Time Expense Tracker**: Log manual category purchases (Description, Category, Amount, custom Transaction Date). Displays side-by-side comparative bars for actual spend vs plan estimates.
7. **Ticket Booking Checkout**: Requires password step-up verification before booking. Checklist checkout lets users choose a hotel stay from a dropdown of recommendations, returning mock confirmations (`MOCK-CONF-xxxx`).
8. **Public Sharing Link**: Share read-only travel plans with friends or family via a public URL bypass.
9. **Print PDF Layout**: Features CSS styles optimized for browser printing and PDF exports.
10. **i18n Localization**: Supports English and Spanish localization switchers in the header.

---

## 🔗 Deployed Public URL Structure

Shared travel plans are publicly accessible via the following URL path format:
```
http://localhost:3000/share/<tripId>
```
*Example: `http://localhost:3000/share/8f20b651-5f91-4af7-95db-4d6dd981d6db`*

---

## 🛠️ Project Structure

```
ai/
├── backend/
│   ├── src/             # Express API, Controllers, Middlewares, Services
│   ├── prisma/          # SQLite database schema and migration logs
│   ├── package.json
│   └── tsconfig.json
└── frontend/
    ├── src/             # React/Vite Pages, Contexts, Hooks, Styles, Locales
    ├── package.json
    └── tsconfig.json
```

---

## 💻 Quick Start & Run Instructions

### 1. Backend Setup
1. Open a terminal in `backend/`
2. Install dependencies: `npm install`
3. Run Prisma migrations: `npx prisma migrate dev --name init`
4. Start the server: `npm start` (Runs on `http://localhost:5000`)

### 2. Frontend Setup
1. Open a terminal in `frontend/`
2. Install dependencies: `npm install`
3. Start the dev server: `npm run dev` (Runs on `http://localhost:3000`)
