# TMS Admin Dashboard (Next.js)

Production-ready admin panel to manage employees, hospitals, and attendance logs.

## Stack

- Next.js App Router
- Tailwind CSS
- Axios
- Chart.js + react-chartjs-2

## Pages

- `/login` - admin login
- `/dashboard` - stats + attendance charts
- `/users` - approve/reject users, assign hospital
- `/hospitals` - add/edit hospital with lat/lng/radius
- `/attendance` - attendance logs with filters, image preview, CSV export

## Setup

1. Install dependencies

```bash
npm install
```

2. Configure environment

```bash
cp .env.local.example .env.local
```

3. Run

```bash
npm run dev
```

## API Base URL

Set in `.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Backend Endpoints Used

Primary:
- `POST /auth/login`
- `GET /users`
- `PUT /users/:id/approve`
- `PUT /users/:id/reject`
- `PUT /users/:id/assign-hospital`
- `POST /hospitals`
- `GET /hospitals`
- `PUT /hospitals/:id`
- `GET /attendance`

## Notes

- JWT token is stored in localStorage and attached as `Authorization: Bearer <token>`.
- Cloudinary image preview is supported (`res.cloudinary.com` remote config added).
