# dbys

Online booking for doctor appointments, with separate screens for patients, doctors and administrators.

The doctors, patients and clinics in the demo data are made up. This is not a medical service.

## What it does

- **Patients:** sign up with email or Google, find a doctor, book a free time, book for a family member,
  reschedule, cancel, book the same doctor again and read visit notes.
- **Doctors:** accept or decline requests, set working hours and days off, write notes and prescriptions.
- **Administrators:** users, doctors, applications, appointments, specialties, reviews, messages and an
  activity log.

## Run it

`package.json` asks for Node 26. It was last tested with Node 22 on Windows.

```powershell
npm install
npm run dev
```

Open http://localhost:5173. With no `MONGO_URI` set, a temporary database starts and fills with demo data.

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, typecheck and unit tests |
| `npm run test:e2e` | Browser and accessibility tests |
| `npm run build` then `npm start` | Production build |

Settings are listed in `server/.env.example` and `client/.env.example`.

## Before real patients use it

- Remove the one-click demo sign-in.
- Email addresses are not verified and there is no password reset. Both need an email sender.
- Payments are simulated. No money moves.
- Times are in India time and prices in rupees.

## Licence

MIT. See [LICENSE](LICENSE).
