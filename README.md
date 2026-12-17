# Ridezy — University Carpooling & Ride-Sharing Platform

**Course:** Visual Programming (Fall 2026)  
**Institution:** Bahria University, Islamabad Campus  

## Project Overview
Ridezy is a full-stack, real-time university carpooling web application designed for students and faculty. Drivers publish campus commutes with exact interactive map pickup/drop-off pins, vehicle details, and fare splits, while passengers filter live rides by direction, city, university, date, and pickup area. Driver WhatsApp contacts remain masked until a booking request is explicitly accepted.

## Group Members
| Name | Enrollment Number | GitHub |
| :--- | :--- | :--- |
| Muhammad Hamza Manzoor | 09-131242-055 | [@hamzamanzoor0055](https://github.com/hamzamanzoor0055) |
| Abdul Momin | 09-131242-003 | *([@victor6273737](https://github.com/victor6273737/))* |

## Tech Stack
* **Frontend:** React (Vite), Tailwind CSS, Leaflet.js (OpenStreetMap)
* **Architecture:** 4-Layer Design (Presentation, Domain/Service OOP Layer, Repository Layer, Relational Persistence)
* **Database:** 4-Table Relational SQL Schema (`profiles`, `vehicles`, `rides`, `bookings`)
* **Authentication:** Email/Password & Google OAuth 2.0

## Documentation (`docs/`)
* `docs/Proposal.pdf` — Problem Formulation & Project Proposal
* `docs/SRS.pdf` — Software Requirements Specification (IEEE 830 aligned)
* `docs/SDS.pdf` — Software Design Specification (IEEE 1016 aligned)
* `docs/Low_Fidelity_Prototype.pdf` — Hand-drawn wireframes of key user flows

## How to Run Locally
1. Clone the repository:
   ```bash
   git clone [https://github.com/hamzamanzoor0055/ridezy.git](https://github.com/hamzamanzoor0055/ridezy.git)
   cd ridezy

## Technology Stack
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router 7, Lucide icons
- **Maps:** Leaflet and react-leaflet with OpenStreetMap tiles
- **Backend:** Supabase (PostgreSQL, Auth with email and Google, Row Level Security, Realtime)
- **Contact:** WhatsApp deep links, unlocked only after a booking is accepted

## Team Members
| Name | GitHub | Role |
|------|--------|------|
| Hamza Manzoor | [@hamzamanzoor0055](https://github.com/hamzamanzoor0055) | Application development, database design |
| Abdul Momin | [@victor6273737](https://github.com/victor6273737) | Documentation, testing, code review |

## Project Structure
- `src/pages` - route-level screens (feed, post ride, ride details, my rides, profile, auth)
- `src/components` - reusable UI, map, ride and layout components
- `src/context` - auth, theme and toast providers
- `src/lib` and `src/utils` - formatting, WhatsApp, geocoding, routing and stats helpers
- `supabase` - SQL schema, RLS policies and migrations
- `tests` - unit tests for the helper libraries

## Environment Variables
| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon public key |
| `VITE_REQUIRE_UNI_EMAIL` | Optional. `true` requires a .edu / .edu.pk email at registration |

Never commit the real `.env` file. It is listed in `.gitignore`.

## Database Setup
1. Create a project in the Supabase dashboard.
2. In **SQL Editor**, run `supabase/schema.sql`.
3. Run `supabase/rls_policies.sql`.
4. For an existing database, run the numbered scripts in `supabase/migrations/` in order.
5. Copy the Project URL and anon key from **Project Settings -> API** into `.env`.

Full details: [supabase/README.md](supabase/README.md).



## Running Tests
Unit tests use **Vitest** and cover formatting, WhatsApp link/message builders, and commuter CO₂/earnings calculations.
Run `npm test` in the project root to execute the test suite in `tests/` (`format.test.js`, `whatsapp.test.js`, `stats.test.js`).

## Demo Video

https://github.com/user-attachments/assets/f819bec0-8215-43fc-ac34-bc33d358038a