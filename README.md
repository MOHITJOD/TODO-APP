# Todo App (Node + Express + MongoDB)

Simple todo app with registration/login (JWT) and per-user todos. Includes a minimal static frontend.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` in project root:

```
PORT=4000
MONGO_URI=mongodb://localhost:27017/todo_app
JWT_SECRET=change_this_secret
```

3. Run the server (dev):

```bash
npm run dev
```

Open http://localhost:4000

## API
- POST `/api/auth/register` { email, password }
- POST `/api/auth/login` { email, password } -> { token }
- GET `/api/todos` (Bearer token)
- POST `/api/todos` { title } (Bearer token)
- PATCH `/api/todos/:id` { title?, completed? } (Bearer token)
- DELETE `/api/todos/:id` (Bearer token)

## Notes
- Frontend served from `public/`.
- For production, set strong `JWT_SECRET` and a hosted MongoDB `MONGO_URI`.

