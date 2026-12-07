# Project Specification: Ridezy — University Carpooling Web App

Build a complete, modern, responsive full-stack web application for **Ridezy** (*"Every Journey Starts Together."*), a university-focused ride-sharing and carpooling platform.

---

## 1. Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Lucide React (icons)
- **Maps:** Leaflet.js + `react-leaflet` with OpenStreetMap tiles (100% free, no API key required)
- **Backend & Database:** Supabase (`@supabase/supabase-js`)
  - PostgreSQL Database
  - Supabase Auth (Email/Password + Google OAuth)
  - Row Level Security (RLS) & PostgreSQL RPC functions
- **Driver–Passenger Contact:** Direct WhatsApp redirect (`https://wa.me/<number>?text=...`) unlocked ONLY after a booking request is accepted.

---

## 2. Brand Identity & Design System
- **Brand Name:** Ridezy ("Ride" in Deep Navy `#101827`, "zy" in Vibrant Teal `#29C7B5`)
- **Tagline:** "Every Journey Starts Together."
- **Theme Support:** Full Light Mode and Dark Mode toggle (persisted in `localStorage` and toggled via Tailwind's `dark` class).

### Exact Color Palette
- **Core Brand:**
  - Deep Navy: `#101827`
  - Vibrant Teal: `#29C7B5`
  - Teal Hover (Light): `#1FA899` | Teal Hover (Dark): `#38D6C5`
  - Soft Teal Tint: `#E6F9F7` (Light) / `rgba(41, 199, 181, 0.14)` (Dark)
- **Light Mode:**
  - Page Background: `#F8FAFC` | Card Surface: `#FFFFFF`
  - Primary Text: `#101827` | Secondary Text: `#4B5563`
  - Primary Button: `#29C7B5` with `#101827` text
  - Secondary Button: `#101827` with `#FFFFFF` text
  - Border: `#E2E8F0` | Focus Ring: `#29C7B5`
- **Dark Mode:**
  - Page Background: `#0B111D` | Card Surface: `#101827` | Elevated Surface: `#1A2436`
  - Primary Text: `#F8FAFC` | Secondary Text: `#94A3B8`
  - Primary Button: `#29C7B5` with `#0B111D` text
  - Secondary Button: `#1E293B` with `#F8FAFC` text
  - Border: `#1E293B` | Focus Ring: `#29C7B5`

---

## 3. Supabase Database Schema & Security
Provide a complete `supabase_schema.sql` file I can run directly in the Supabase SQL Editor, containing:

1. **`profiles` table** (linked to `auth.users.id`):
   - `id` (UUID, PK, FK -> `auth.users.id` on delete cascade)
   - `full_name` (text)
   - `email` (text)
   - `whatsapp_number` (text, international format without `+`, e.g., `923001234567`)
   - `city` (text)
   - `university` (text)
   - `vehicle_model` (text, nullable)
   - `vehicle_color` (text, nullable)
   - `vehicle_plate` (text, nullable)
   - `avatar_url` (text, nullable)
   - `created_at` (timestamp)
   - Include a Postgres trigger to automatically create a `profiles` row when a new user signs up via Auth.

2. **`rides` table**:
   - `id` (UUID, PK)
   - `driver_id` (UUID, FK -> `profiles.id`)
   - `city` (text)
   - `university` (text)
   - `direction` (text: `'to_uni'` or `'from_uni'`)
   - `pickup_area` (text)
   - `pickup_lat` (double precision)
   - `pickup_lng` (double precision)
   - `departure_time` (timestamptz)
   - `total_seats` (int)
   - `available_seats` (int)
   - `fare_per_seat` (numeric)
   - `vehicle_model` (text)
   - `vehicle_color` (text)
   - `vehicle_plate` (text)
   - `notes` (text, nullable)
   - `status` (text: `'active'` or `'cancelled'`, default `'active'`)
   - `created_at` (timestamp)

3. **`bookings` table**:
   - `id` (UUID, PK)
   - `ride_id` (UUID, FK -> `rides.id` on delete cascade)
   - `passenger_id` (UUID, FK -> `profiles.id`)
   - `seats_requested` (int, default 1)
   - `status` (text: `'pending'`, `'accepted'`, `'rejected'`, `'cancelled'`, default `'pending'`)
   - `created_at` (timestamp)
   - Unique constraint on `(ride_id, passenger_id)` so a user cannot spam duplicate requests on the same ride.

4. **Database Functions (RPC) & RLS:**
   - Enable RLS on all tables with clean policies (authenticated users can read active rides; only drivers can edit/cancel their own rides; passengers can create/cancel their own bookings; drivers can accept/reject bookings for their rides).
   - Create a Postgres RPC function `accept_booking(booking_id UUID)` that atomically checks `available_seats >= seats_requested`, updates the booking status to `'accepted'`, and decrements `available_seats` on the ride.
   - Create a Postgres RPC function `cancel_booking(booking_id UUID)` that cancels the booking and restores `available_seats` if it was previously `'accepted'`.

---

## 4. 7-Page Application Architecture & Features

### Global Layout
- **Public Navbar (Landing):** Ridezy logo, Light/Dark mode toggle, Login, Sign Up.
- **Authenticated Navbar:** Ridezy logo, navigation links (**Ride Feed**, **Post a Ride**, **My Rides**), Light/Dark mode toggle, and Profile avatar dropdown (**Profile**, **Logout**).
- **Protected Routes:** Redirect unauthenticated users to `/login`.

### Page 1: Landing Page (`/`) — Public
- Static marketing page (no live ride data or auth required).
- **Hero Section:** Ridezy branding, *"Every Journey Starts Together."*, concise value prop, and **Get Started** CTA (`/register`).
- **How It Works (3 Static Steps):** 1. Select Your Campus, 2. Find or Post a Ride, 3. Connect & Go on WhatsApp.
- **Why Ridezy (3 Highlights):** Split fuel costs, travel with fellow students, map-based pickup discovery.
- **Footer:** Logo, tagline, copyright.

### Page 2: Auth Pages (`/login` & `/register`)
- **Login (`/login`):** "Continue with Google" button + Email/Password form with show/hide password toggle and inline error handling. Redirects to `/rides`.
- **Sign Up (`/register`):** "Continue with Google" button + Registration form (Full Name, Email, WhatsApp Number, Password, Confirm Password, Default City, Default University).
- **Google OAuth Onboarding Modal:** If a logged-in user's profile is missing `whatsapp_number`, `city`, or `university`, show a blocking 1-step onboarding modal to complete those fields before using the app.

### Page 3: Ride Feed (`/rides`) — Protected
- **Top Filter Bar:** City & University dropdowns (pre-filled from profile, switchable), Direction toggle (**To University** / **From University**), Date filter, and Pickup Area text search.
- **Split View (Desktop) / Toggle View (Mobile):**
  - **Interactive Leaflet Map:** Shows user's current location (with browser geolocation permission) and clickable markers for each filtered ride's pickup point.
  - **Ride Cards List:** Driver name/avatar, pickup area -> destination, date & time, seats left, fare per seat, and **View Details** button (`/rides/:id`).
- **Empty State:** Clean message with a shortcut button to **Post a Ride**.

### Page 4: Ride Details (`/rides/:id`) — Protected
- **Route Map Preview:** Leaflet map displaying the pickup pin.
- **Trip Details Card:** Pickup area, city, university, direction, date & time, available seats, fare per seat, vehicle details, and driver notes.
- **Driver Summary:** Name, avatar, and university. *(Keep WhatsApp number hidden here unless booking is accepted.)*
- **Dynamic Booking Panel:**
  - *Not Requested:* Seat selector (1 to `available_seats`) + **Request Seat** button.
  - *Pending:* Status badge + **Cancel Request** button.
  - *Accepted:* Confirmed badge + unlocked **Contact on WhatsApp** button (`wa.me` link with pre-filled message containing the ride date and pickup area).
  - *Full / Own Ride:* Show "Ride Full" or a button to manage requests in `/my-rides`.

### Page 5: Post a Ride (`/post-ride`) — Protected
- **Form Fields:** City & University (pre-filled from profile), Direction toggle (**To University** / **From University**), Pickup Area/Landmark text input, **Interactive Leaflet Map Pin Picker** (click map to set `pickup_lat` & `pickup_lng`), Date & Time picker, Available Seats, Fare per Seat, Vehicle Details (auto-filled from profile if saved), and optional Trip Notes.
- **Submit:** Validates inputs, inserts into `rides`, and redirects to `/my-rides`.

### Page 6: My Rides (`/my-rides`) — Protected
- **Tab 1 — Booked Rides (Passenger):** List of requested rides with status badges (`Pending`, `Accepted`, `Rejected`, `Cancelled`), **Cancel Request** button, and unlocked **Contact on WhatsApp** button for accepted rides.
- **Tab 2 — Posted Rides (Driver):** List of published rides with remaining seats, **Cancel/Delete Ride** option, and an **Incoming Requests** list for each ride with **Accept** (calls `accept_booking` RPC) and **Reject** buttons. Accepting unlocks a **Contact on WhatsApp** button for that passenger.

### Page 7: Profile (`/profile`) — Protected
- Editable fields: Full Name, WhatsApp Number, Default City, Default University, Saved Vehicle Details (Model, Color, Plate).
- Read-only Email display.
- Light/Dark mode toggle, Change Password form (for email/password users), and Logout button (redirects to `/`).

---

## 5. Deliverables & Code Quality
1. Generate the full React + Vite + Tailwind project structure with clean, modular components and a centralized `src/lib/supabase.js` client.
2. Include a curated list of major Pakistani cities and universities (e.g., Islamabad, Rawalpindi, Lahore, Karachi, etc.) in a `src/data/locations.js` file so dropdowns work immediately out of the box.
3. Provide `.env.example` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), `supabase_schema.sql`, and a short `README.md` explaining how to configure Google OAuth in Supabase and run the app locally.