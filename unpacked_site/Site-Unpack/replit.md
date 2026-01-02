# Replit.md

## Overview

This is a Discord vouching automation tool with a web-based admin dashboard. The application allows users to manage Discord tokens, generate access keys, and run automated vouching jobs that send messages to Discord channels. It features a cyberpunk-themed React frontend with an Express.js backend, using PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with custom cyberpunk theme (cyan/dark color scheme)
- **UI Components**: shadcn/ui component library (New York style variant) built on Radix UI primitives
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Build Tool**: Vite with path aliases (@/, @shared/, @assets/)

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful endpoints defined in `shared/routes.ts` with Zod validation schemas
- **Authentication**: Passport.js with local strategy, session-based auth using express-session
- **Session Store**: MemoryStore (in-memory, suitable for development)

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts` - shared between frontend and backend
- **Tables**: 
  - `users` - Admin and regular user accounts
  - `discordTokens` - Pool of Discord authentication tokens
  - `accessKeys` - Generated keys with usage limits and configuration
  - `vouchJobs` - Job queue for vouch automation tasks
- **Migrations**: Drizzle Kit with `db:push` command

### Authentication Flow
- Random credential generation for signup (security-focused approach)
- Password hashing using Node.js crypto (scrypt with salt)
- Session cookies with configurable secrets
- Admin flag on user accounts for elevated privileges

### Build System
- Development: `tsx` for direct TypeScript execution with Vite dev server
- Production: Custom build script using esbuild for server, Vite for client
- Output: `dist/` directory with `public/` subdirectory for static assets

## External Dependencies

### Database
- **PostgreSQL**: Required, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Database toolkit with type-safe queries

### Discord Integration
- Discord tokens stored in database for automated message sending
- Custom Python script in attached_assets for Discord API interaction (reference only)

### Session Management
- `express-session`: Cookie-based session handling
- `connect-pg-simple`: PostgreSQL session store (available but MemoryStore currently used)
- `passport` / `passport-local`: Authentication middleware

### Key Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (required)
- `SESSION_SECRET`: Session encryption key (defaults to "secret" in development)
- `NODE_ENV`: Environment mode (development/production)

### Frontend Libraries
- `@tanstack/react-query`: Async state management
- `react-hook-form` + `@hookform/resolvers`: Form handling with Zod validation
- `lucide-react`: Icon library
- `date-fns`: Date formatting utilities
- `wouter`: Client-side routing