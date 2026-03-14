# Subscription Management Frontend

Frontend application for subscription management, service catalog administration, customer operations, and audit tracking.

## Executive Summary

This Angular 15 frontend is designed for operational teams to manage the complete subscription lifecycle:

- monitor business KPIs through dashboards
- manage clients, services, offers, and subscriptions
- control user access with roles and granular permissions
- trace changes through a detailed audit journal
- support multilingual usage (French, English, Arabic with RTL)

The application is responsive, permission-driven, and integrated with backend APIs using JWT-based authentication.

## Important Business Features

### 1. Secure Authentication and Access Control

- login flow with validation and translated error handling
- JWT token attached automatically to API requests
- automatic refresh token handling on `401` responses
- route-level permission checks via `AuthGuard`
- dynamic menu filtering based on current user permissions

### 2. Dashboard and Global KPIs

- global metrics: clients, active subscriptions, active offers, services
- service-based cards with revenue and subscription stats
- smart aggregation from multiple API resources (`technologies`, `plans`, `subscriptions`, `clients`)
- offer details modal from dashboard cards

### 3. Client Management

- list and grid views with responsive behavior
- search across name, email, sector, phone, and status
- create, edit, and delete client records
- client status activation/deactivation
- client details modal
- photo upload support (URL or local file)
- export clients to PDF or Excel

### 4. Services (Technologies) Management

- create and edit services with category, description, API URL, and availability
- status toggling and archive logic
- dependency-aware deletion strategy:
- no linked offers: delete service
- linked offers without subscriptions: delete offers then delete service
- linked subscriptions: archive offers/service to preserve business integrity
- image upload with client-side compression

### 5. Offers (Plans) Management

- create and edit subscription plans with validation
- commercial period support (`commercialStartDate`, `commercialEndDate`)
- active vs archived filtering
- expiry-aware display logic
- assign plans to one service
- archive offers with business-safe behavior when linked to active subscriptions
- offer detail modal and status toggling

### 6. Subscriptions Management

- create, edit, delete, and inspect subscriptions
- attach one or more plans to a subscription
- auto-filter selectable plans by commercial validity and active status
- status workflow: `ACTIVE`, `CANCELLED`, `EXPIRED`
- effective status computation (including end-date expiry)
- automatic persistence of expired status updates
- modal-based details and CRUD flow

### 7. Audit Journal and Traceability

- full audit log listing with newest-first sorting
- filtering by entity, action, date range, and text search
- detailed diff view (before/after) for updates
- robust parsing of nested or encoded audit payloads
- export logs to PDF or Excel with active filters

### 8. User, Role, and Permission Administration

- user CRUD with role assignment and account status management
- role CRUD with backend-driven permission matrix
- grouped permission UI by module and action
- translated role/permission labels for better usability

### 9. Profile Management

- profile view/update for current or selected user
- password update with confirmation validator
- profile image upload and compression

### 10. Internationalization and RTL Support

- supported languages: French (`fr`), English (`en`), Arabic (`ar`)
- runtime language switching
- RTL/LTR direction handling from persisted config
- translated labels/messages across all major business modules

## Frontend Architecture Highlights

- Angular 15 modular architecture with lazy-loaded feature modules
- shared core modules for layout, directives, pipes, and UI infrastructure
- route protection using authentication + permission checks
- reactive forms with validation rules in all critical CRUD flows
- responsive UI patterns for desktop and mobile views
- consistent user feedback using `ngx-toastr` and `sweetalert2`

## Main Functional Modules

- `dashboards` - analytics and KPIs
- `clients` - customer records and export
- `technologies` - service catalog lifecycle
- `offres` - commercial plans
- `abonnements` - subscription lifecycle
- `historique` - audit and traceability
- `parametres` - user/role/permission administration
- `profile` - account and password management

## Tech Stack

- Angular `15.2.x`
- TypeScript `4.9.x`
- RxJS `6.6.x`
- Bootstrap `4.6`
- ngx-translate for i18n
- ngx-toastr + SweetAlert2 for notifications and confirmations
- ng-bootstrap and ng-select for form/modals/UI controls

## API Configuration

Configured in `src/environments`:

- development API base: `http://localhost:8085/api`
- production API base: `http://localhost:8080/api`

## Run and Build

Install dependencies:

```bash
npm install
```

Run locally:

```bash
npm start
```

Build (context base-href `/documaniarm/`):

```bash
npm run build
```

Production build:

```bash
npm run build:prod
```

Run tests:

```bash
npm test
```

## Quality Notes

- the frontend already contains unit test setup (Karma/Jasmine)
- current tests are present but limited in coverage
- permission-driven UI behavior is implemented in both routing and menu rendering layers


