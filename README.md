# Meeting & Task Planner

A full-stack web application for planning meetings, tracking action items arising from them, and monitoring team productivity across an organization. Built around a role-based workflow for Collectors, Organizers, HODs, and Employees.

## Tech Stack

**Backend**
- Java 17, Spring Boot 3.4
- Spring Data JPA, Spring Security, Bean Validation
- MySQL
- JWT authentication with refresh tokens
- Swagger / OpenAPI for API docs
- Apache POI (Word) + OpenPDF (PDF) for report/MoM generation

**Frontend**
- React 18 (Vite)
- React Router
- React Hook Form + Zod (form validation)
- Recharts (analytics dashboards)
- Axios, Bootstrap, SweetAlert2, React Toastify

## Features

- **Role-based access control** — Collector, Organizer, HOD, and Employee roles with tailored dashboards and permissions
- **Meeting management** — create, edit, and track meetings with participants, notes, mode, and status
- **Task tracking** — assign tasks from meetings, track priority/status, attach files, monitor progress to completion
- **Attendance tracking** for meeting participants
- **Minutes of Meeting (MoM) generation** — export meeting notes as PDF or Word documents
- **Analytics & reporting dashboards** — role-specific views covering department performance, task ratios, bottlenecks, backlog trends, and attendance-task correlation
- **Notifications** and **user activity logs**
- **JWT authentication** with secure access/refresh token flow
- **RESTful API** documented via Swagger UI

## Project Structure

```
meeting-and-task-planner/
├── Dev-Meeting-And-Task-Planner-DIMR-Backend/   # Spring Boot REST API
│   └── src/main/java/com/meetingtaskpanner_backend/
│       ├── controller/    # REST endpoints
│       ├── service/       # Business logic
│       ├── repository/    # Spring Data JPA repositories
│       ├── entity/        # JPA entities
│       ├── dto/           # Request/response DTOs
│       ├── config/        # Security, CORS, Swagger, etc.
│       └── util/          # Helper utilities
└── Dev-Meeting-And-Task-Planner-DIMR-Frontend/  # React (Vite) SPA
    └── src/
        ├── pages/         # Route-level pages
        ├── components/    # Feature components (task, attendance, dashboard, etc.)
        ├── services/      # API service layer
        ├── context/       # React context providers
        └── shared/        # Shared UI components & utils
```

## Getting Started

### Prerequisites

- Java 17+
- Maven
- Node.js 18+
- MySQL

### Backend Setup

1. Navigate to the backend folder:
   ```bash
   cd Dev-Meeting-And-Task-Planner-DIMR-Backend
   ```
2. Create a `.env` file in this directory with the following variables:
   ```
   DB_URL=jdbc:mysql://localhost:3306/your_db_name
   DB_USER=your_db_username
   DB_PASSWORD=your_db_password

   JWT_SECRET=your_jwt_secret
   JWT_EXPIRATION_MS=your_access_token_expiry
   JWT_REFRESH_EXPIRATION_MS=your_refresh_token_expiry

   SERVER_PORT=8081
   ```
3. Run the application:
   ```bash
   ./mvnw spring-boot:run
   ```
   The API will start on `http://localhost:8081` (or your configured `SERVER_PORT`).
4. Swagger UI will be available at `http://localhost:8081/swagger-ui.html`.

### Frontend Setup

1. Navigate to the frontend folder:
   ```bash
   cd Dev-Meeting-And-Task-Planner-DIMR-Frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
   The dev server proxies `/api` requests to the backend at `http://localhost:8081`.

## API Overview

Core REST resources exposed by the backend:

- `Auth` — login, token refresh, session handling
- `Meetings` — CRUD, participants, notes, status
- `Tasks` — CRUD, assignment, priority/status updates
- `Attendance` — meeting attendance tracking
- `Employees` — employee/user records
- `Attachments` — file uploads linked to tasks/meetings
- `Notifications` — user notifications
- `User Logs` — activity/audit logs
- `Analytics` — dashboards and reporting data

## License
MIT License

Copyright (c) 2026 Pravin_2211

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

