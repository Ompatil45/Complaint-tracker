# Hostel Buddy

Hostel Buddy is a full-stack hostel complaint management application that helps residents report maintenance issues and caretakers manage them through resolution. It replaces scattered messages and manual follow-ups with an organized complaint feed, private resident records, and a caretaker dashboard.

## Features and functionality

### Residents

- Register or sign in as a resident.
- Submit complaints with a title, description, category, and location.
- Add an optional community summary visible to signed-in residents.
- View the shared community complaint feed, sorted from newest to oldest, and filter by status or overdue complaints.
- Use the floating **+** button to report a new issue.
- Review personal complaint details, current priority, status history, and resolution notes in My complaints.

### Caretakers

- Register using a private invitation code.
- Review incoming complaints in a dedicated dashboard with status counts and a resolution rate.
- Search and filter complaints by category, status, title, or room number.
- Assign priority and update complaints from Open to In progress to Resolved.
- Add a resolution note when completing a complaint.

### Shared features

- Responsive landing page, role-based authentication, and dashboards.
- Automatic complaint feed updates, pagination, and status indicators.
- Private names, room numbers, original complaint descriptions, and history are accessible only to the complaint owner and authorized caretakers.
- Cookie-based sessions, server-side role checks, input validation, password hashing, rate limiting, and CSRF protection.

## Technologies used

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router |
| Styling | Tailwind CSS 4, Oswald and Barlow |
| Data fetching | TanStack React Query |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas, Prisma ORM |
| Validation and security | Zod, Argon2, Helmet, cookie-parser, CORS, express-rate-limit |
| Testing | Vitest, Supertest, Playwright, axe |

## Application architecture

The project uses npm workspaces with separate client and server applications. The React client communicates with the Express REST API, which validates and authorizes requests before accessing MongoDB Atlas through Prisma.

```mermaid
flowchart LR
    Resident[Resident] --> Client[React client]
    Caretaker[Caretaker] --> Client
    Client -->|REST API and session cookies| API[Express API]
    API --> Auth[Authentication and authorization]
    Auth --> Modules[Auth and complaint services]
    Modules --> Prisma[Prisma ORM]
    Prisma --> DB[(MongoDB Atlas)]
```

MongoDB stores users, complaints, status history, and sessions. The community endpoint returns only public complaint metadata and the optional resident-authored summary.

### Project structure

```text
Complaint-tracker/
├── client/
│   └── src/
│       ├── api/             # Credentialed API requests
│       ├── app/             # Routes and providers
│       ├── components/      # Shared layout and states
│       ├── features/        # Landing, authentication, complaints
│       └── styles/          # Tailwind theme and shared styling
├── server/
│   ├── prisma/              # MongoDB data models
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── lib/             # Database and shared utilities
│   │   ├── middleware/      # Security, validation and error handling
│   │   └── modules/         # Authentication and complaint APIs
│   └── tests/               # Unit and API integration tests
├── e2e/                     # Browser and accessibility tests
├── docs/screenshots/        # Application demonstration
└── package.json             # Workspace commands
```

## Setup and installation

### Prerequisites

- Node.js 24 and npm.
- A MongoDB Atlas cluster or compatible MongoDB replica set.
- Google Chrome if running the responsive browser tests.

### 1. Install dependencies

Clone the repository and install its dependencies.

```bash
git clone https://github.com/Ompatil45/Complaint-tracker.git
cd Complaint-tracker
npm install
```

### 2. Configure environment variables

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`.

Set the following values in `server/.env` using your own database connection and private invitation code.

```dotenv
DATABASE_URL="mongodb+srv://USER:PASSWORD@HOST/complaint_tracker?retryWrites=true&w=majority"
PORT=5000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173
CARETAKER_INVITE_CODE=your-private-code
```

Set the caretaker invitation code to at least eight characters if caretaker sign-up is required. Share it only with authorized caretakers. Allow your development machine to connect to the Atlas cluster.

In `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Keep real credentials in local environment files. The repository includes safe `.env.example` templates, and Git ignores the real environment files.

### 3. Prepare the database

Generate the Prisma client and synchronize the schema with your intended development database.

```bash
npm exec -w server -- prisma generate
npm exec -w server -- prisma db push
```

## Run the application

From the repository root:

```bash
npm run dev
```

This starts the React client and Express API together.

| Service | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000/api |
| API health check | http://localhost:5000/api/health |

Open the frontend link, choose a role during sign-up, and sign in. Press Ctrl+C in the terminal to stop both services.

To start the client and server separately, use `npm run dev:client` and `npm run dev:server` in separate terminals.

### Verification commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Build the client and server for production |
| `npm run typecheck` | Verify TypeScript types |
| `npm run lint` | Run ESLint |
| `npm run test:unit -w server` | Run server unit tests |
| `npm run test:integration -w server` | Verify real API routes against MongoDB |
| `npm run test -w client` | Run client unit tests |
| `npm run test:responsive` | Run browser and automated accessibility tests |

Integration tests create isolated test databases on the MongoDB deployment configured by `TEST_DATABASE_URL` or `DATABASE_URL`. Use a development or test deployment.

## Application demonstration

### 1. Role-based sign-in

Residents and caretakers select their account role when signing in. The email address is masked for this demonstration.

![Role selection on the Hostel Buddy sign-in page](docs/screenshots/role-sign-in.png)

### 2. Resident community dashboard

Residents see shared complaints in newest-first order. Status filters help them track current issues, and the floating add button opens the complaint submission form.

![Resident community complaint cards, status filters, and floating add button](docs/screenshots/community-dashboard.png)

### 3. Caretaker dashboard

Caretakers see incoming complaints, priorities, and a status overview. They can open a complaint to review its details and update its progress.

![Caretaker dashboard with incoming complaint cards and status overview](docs/screenshots/caretaker-dashboard.png)

## AI development experience with Code0

I used Code0 during development as a planning, testing, and review assistant. It helped me organize the project before development, verify the application workflow at the API level, and review security considerations before preparing the application for deployment. I used its feedback to guide my development decisions and check that the resident and caretaker workflows behaved as intended.

### Specific tasks where I used Code0

1. **Architecture planning:** Planned the full-stack structure, including the React client, Express API, Prisma and MongoDB database models, and separation of frontend and backend responsibilities.
2. **Workflow planning:** Defined how residents submit and track complaints, how caretakers prioritize and resolve them, and how the role-based workflows fit together.
3. **API testing and verification:** Used Code0 to test and verify API routes for authentication, complaint creation, retrieval, access controls, and complaint status updates.
4. **Security review:** Used Code0's Security Reviewer agent to review the application for security concerns and guide checks around authentication, access permissions, input validation, and the handling of sensitive configuration.

Code0 helped establish a structured development workflow and identify issues to verify during testing and review.
