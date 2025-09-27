# Overview

The Timesheet Anomaly Detector is a comprehensive web application designed to identify suspicious patterns in employee timesheet data. The system implements four core detection rules that analyze timesheet entries against supporting evidence like badge logs, VPN sessions, and task activities. It provides a complete workflow for data ingestion, anomaly detection, review processes, and notifications.

The application serves as a monitoring tool for organizations to ensure timesheet accuracy and detect potential fraud or policy violations through automated rule-based detection combined with manual review capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The client uses a modern React-based single-page application built with:
- **React 18** with TypeScript for type safety
- **Wouter** for lightweight client-side routing instead of React Router
- **TanStack Query** for server state management and caching
- **Radix UI** components with **shadcn/ui** for consistent design system
- **Tailwind CSS** for styling with CSS custom properties for theming
- **Vite** as the build tool and development server

The component structure follows a feature-based organization with shared UI components, hooks for business logic, and pages for route-based views. The architecture emphasizes reusability through a comprehensive design system.

## Backend Architecture

The server implements a Node.js/Express REST API with:
- **Express.js** for HTTP server and routing
- **TypeScript** throughout for type safety
- **Multer** for file upload handling (CSV processing)
- **Better-SQLite3** for local database operations
- Service-oriented architecture with separate concerns for detection, storage, and notifications

The backend follows a layered architecture pattern with clear separation between routes, services, and data access layers. The storage layer provides an abstraction over SQLite operations.

## Data Storage Solutions

The system uses **SQLite** as the primary database with:
- **Drizzle ORM** configured for PostgreSQL (ready for production scaling)
- **Better-SQLite3** for current SQLite implementation
- Schema-first approach with shared TypeScript types
- Tables for timesheets, badge logs, VPN sessions, task logs, anomalies, and reviews

The database design supports both the current SQLite setup and future PostgreSQL migration through Drizzle's database-agnostic approach.

## Detection Engine

The anomaly detection implements four rule-based algorithms:
- **R1**: Missing evidence detection (hours logged without supporting activity)
- **R2**: Excessive hours validation (>12h weekday, >8h weekend) 
- **R3**: Overlapping task detection across different projects
- **R4**: Offsite inconsistency (no physical presence during logged hours)

The detection service processes daily batches, builds feature vectors per employee-project-day, and applies rules to generate ensemble scores. No machine learning is used - detection relies purely on business logic rules.

## Review Workflow System

The application implements a comprehensive review system with:
- **Status tracking**: OPEN → ACK/ESCALATE/DISMISS/CONFIRM transitions
- **Evidence presentation**: Aggregates all supporting data for review
- **Action logging**: Maintains audit trail of all review decisions
- **Bulk operations**: Supports filtering and batch processing

## Authentication and Authorization

Currently implements a simple session-based approach without complex authentication. The architecture is prepared for future integration of proper authentication mechanisms through middleware patterns.

# External Dependencies

## Development and Build Tools
- **Vite** for frontend bundling and development server
- **TypeScript** compiler for type checking across client and server
- **Tailwind CSS** for utility-first styling
- **PostCSS** with Autoprefixer for CSS processing

## Database and ORM
- **Better-SQLite3** for current SQLite database operations
- **Drizzle ORM** with PostgreSQL dialect for future scaling
- **Drizzle Kit** for database migrations and schema management

## UI Component Library
- **Radix UI** primitives for accessible component foundation
- **shadcn/ui** for pre-built component implementations
- **Lucide React** for consistent iconography
- **Class Variance Authority** for component variant management

## Data Processing
- **Multer** for handling CSV file uploads
- **Zod** for runtime schema validation and type inference
- **CSV parsing** utilities for data ingestion workflows

## Notification Integrations
- **Slack Web API** for escalation notifications to Slack channels
- **Axios** for HTTP requests to external webhook endpoints
- **Teams webhook** support for Microsoft Teams notifications

## Development and Testing
- **ESBuild** for production server bundling
- **React Query DevTools** for development debugging
- **Replit plugins** for development environment integration

The system is designed to be deployment-ready with minimal external service dependencies, using SQLite for development and easy PostgreSQL migration for production scaling.