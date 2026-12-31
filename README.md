# Haajri — Company Attendance, OT & Payroll App

> **Developed by UNEBITS**

**Haajri** is a minimalist, high-craft Android & web app for **contractors, site managers, and small businesses** to manage daily wage workers, mark attendance, track overtime (*OT*), edit daily wages (*roji*), log advances (*kharchi*), export **filtered payroll reports**, and generate **direct per-worker Payment Slips in PDF**.

---

## Key Features

- **Daily Attendance Dashboard (Bento Grid)**
  - Real-time payable summary card (Base wages + OT bonus + completion progress bar).
  - Compact stat tiles for **Present**, **Half Day**, **Absent**, and **Total OT Hours**.
  - Horizontal date strip, worker search, and one-tap **Mark All Present**.
- **Workers & Editable Daily Roji**
  - Add, search, and view worker profiles with trade, phone, site, and monthly attendance heatmap.
  - Dedicated **Edit Roji** drawer with live hourly & 26-day estimates.
  - Apply rate changes **from today onward** or across the **full current month**, with wage history.
- **Overtime (OT) & Advances (Kharchi)**
  - Add OT per worker with **Hourly Multiplier** (`1×`, `1.5×`, `2×`) or **Fixed ₹ Amount** + site notes.
  - Record and deduct advances/kharchi from each worker's net payable balance.
- **Direct Worker Payment Slip PDF**
  - Generate a crisp, printable **Payment Slip PDF** for any individual worker directly from `Workers`, `Hisaab`, or Worker Detail.
  - Includes company/site name, slip reference ID, worker details, earnings/deductions table, attendance & OT log, advances deducted, **Net Payable**, and **Worker Signature / Authorised Signatory** lines.
- **Company Payroll PDF Report**
  - Export an all-workers summary table with KPI cards and grand totals.
- **Flexible Period Filters (Both PDFs)**
  - **1 Month** · **3 Months** · **6 Months** · **12 Months** · **All Year** · **Custom Date Range**
  - Live preview before downloading + native Android Save/Share sheet.
- **Authentication & Cloud Sync**
  - **Firebase Auth** (Login / Sign Up using Mobile Number or Email + Password).
  - **Firestore Cloud Sync** (`haajri_company_users/{uid}`) with offline `localStorage` fallback.
  - Secure account metadata (`uid`, `name`, `identifier`, `role`, `companyName`, `createdAt`, `lastLoginAt`).
- **Design & Craft**
  - Animated Splash Screen with custom **3D brushed-titanium & amber architectural logo** and **DEVELOPED BY UNEBITS** credit.
  - Obsidian Dark & Luxury Light theme toggle.
  - Floating glassmorphic bottom dock, `Plus Jakarta Sans` + `tabular-nums`, and smooth Framer Motion spring animations.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide Icons
- **Mobile:** Capacitor (Android) with `@capacitor/filesystem` & `@capacitor/share`
- **Backend / Auth:** Firebase Authentication & Cloud Firestore
- **PDF Engine:** `jsPDF` + `jspdf-autotable`

---

## Local Setup

> **Note:** Firebase credentials (`google-services.json` and `.env.local`) are intentionally excluded via `.gitignore`.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` in the project root:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```
3. Place your Android `google-services.json` inside `android/app/`.
4. Run locally:
   ```bash
   npm run dev
   ```
5. Build & sync Android:
   ```bash
   npm run build
   npx cap sync android
   ```

---

## Security Highlights

- `android:allowBackup="false"` to prevent local data extraction via device backup.
- Strict Firebase Auth (no plaintext passwords stored locally or in Firestore).
- Local session & cached data wiped automatically on Sign Out.
- Cloud-sync `cloudReady` guard prevents blank local state from overwriting existing Firestore data.
- `androidScheme: "https"` and `allowMixedContent: false`.

---

## Credits

**Developed by [UNEBITS](https://github.com/tejasdhakate)**  
Package ID: `com.haajri.roji`
