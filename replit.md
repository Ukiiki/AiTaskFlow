# AI-Powered Focus Assistant

## Overview

This is a personal AI-powered focus assistant designed for Mac that helps users prioritize tasks and maintain focus. The application combines AI-driven task prioritization with focused work sessions, providing a comprehensive productivity solution.

## User Preferences

- **Communication style**: Simple, everyday language
- **Voice Input**: Uses Wispr Flow for voice-to-text input (4x faster than typing)
- **Browser**: Primarily uses Chrome, optimized for Chrome compatibility
- **AI Assistant**: SOL with text-to-speech responses for natural conversation - core feature for speaking to the assistant

## System Architecture

The application follows a full-stack architecture with a clear separation between client and server components:

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui component library
- **State Management**: TanStack React Query for server state, React hooks for local state
- **Animation**: Framer Motion for smooth UI transitions
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized builds

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **API Design**: RESTful endpoints with TypeScript validation
- **Session Management**: PostgreSQL session store

### Desktop Integration
- **Target Platform**: macOS desktop application (designed for future Tauri integration)
- **Menu Bar**: Native macOS menu bar integration planned
- **Global Shortcuts**: Cmd+Shift+F hotkey support
- **Voice Integration**: Optimized for Wispr Flow voice input, with experimental wake word support ("Hey Flow", "Flow Flow")

## Key Components

### AI Service Integration
- **Provider**: OpenAI API (using gpt-4o model and Realtime API)
- **Functionality**: Task prioritization based on deadlines, energy requirements, and user patterns
- **Voice Technology**: OpenAI's speech-to-speech Realtime API for natural conversation
- **Chat Interface**: Natural language interaction with real-time voice responses

### Focus Timer System
- **Timer Type**: Pomodoro-style focus sessions (default 45 minutes)
- **Visual Elements**: Liquid-style progress indicator, always-on-top red banner
- **Picture-in-Picture**: Draggable floating timer window
- **SOL Integration**: Real-time voice conversation for task guidance and motivation
- **Smart Reminders**: SOL voice reminders with customizable intervals (5-60 minutes)
- **Reminder Styles**: Gentle, moderate, or firm interruptions based on user preference
- **Custom Messages**: Ability to send instant voice reminders through SOL

### Task Management
- **CRUD Operations**: Full task management with priority levels, deadlines, and categories
- **Task Properties**: Title, description, priority (low/medium/high), deadline, energy required, estimated duration
- **Feedback System**: Task completion feedback to train AI recommendations
- **Voice Creation**: "Add task: Call dentist high priority due tomorrow"
- **Brain Dump**: Quick capture area for unstructured thoughts and ideas before organizing into tasks
- **SOL Integration**: AI assistant helps convert brain dump items into actionable tasks and projects

### Project Management
- **Project Board**: Visual board with bigger goals and milestones
- **Smart Sorting**: Automatically prioritizes by urgency (approaching deadlines + high priority)
- **Status Tracking**: not_started → in_progress → completed workflow
- **Voice Creation**: "Create project: Kitchen remodel due next week"

### User Interface Components
- **Dashboard**: Main interface with AI chat, timer, and task list
- **Focus Banner**: Always-on-top red notification bar during focus sessions
- **Stats Section**: Daily productivity metrics and focus time tracking
- **Dark Theme**: Calming ocean-inspired color palette with Navy (#05445E), Blue Grotto (#189AB4), Blue Green (#75E6DA), and Baby Blue (#D4F1F4) colors
- **Glass Effect**: Enhanced transparency with backdrop blur effects for a more calming interface

## Data Flow

### Task Prioritization Flow
1. User submits natural language query via chat interface
2. AI service analyzes current tasks, considering deadlines, priorities, and time context
3. System returns recommended task with detailed reasoning
4. User provides feedback (started/skipped) to improve future recommendations

### Focus Session Flow
1. User selects a task or receives AI recommendation
2. Timer starts automatically with default duration
3. Always-on-top banner displays current task and remaining time
4. System tracks session completion and user behavior
5. Focus session data stored for analytics and AI training

### Data Persistence
- **Tasks**: Stored in PostgreSQL with full audit trail
- **Chat Messages**: Conversation history for context and learning
- **Focus Sessions**: Session data for productivity analytics
- **User Preferences**: Customizable timer durations and notification settings

## External Dependencies

### Core Dependencies
- **@anthropic-ai/sdk**: AI-powered task prioritization
- **@neondatabase/serverless**: Serverless PostgreSQL database
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **framer-motion**: UI animations and transitions

### UI Components
- **@radix-ui/***: Headless UI primitives for accessibility
- **shadcn/ui**: Pre-built component library
- **tailwindcss**: Utility-first CSS framework
- **lucide-react**: Icon library

### Development Tools
- **typescript**: Type safety and developer experience
- **vite**: Fast build tool and dev server
- **drizzle-kit**: Database migrations and schema management

## Deployment Strategy

### Development Environment
- **Local Development**: Vite dev server with hot module replacement
- **Database**: Neon Database with connection pooling
- **Environment Variables**: DATABASE_URL and ANTHROPIC_API_KEY required

### Production Considerations
- **Build Process**: Vite build for client, esbuild for server
- **Database Migrations**: Managed via Drizzle Kit
- **Desktop Distribution**: Future Tauri integration for native Mac app
- **Offline Capability**: Designed for offline work with sync when connected

### Unique Features
- **AI Learning**: System learns from user feedback to improve recommendations
- **Calendar Integration**: Future feature for realistic task scheduling
- **Pattern Recognition**: Tracks user behavior patterns (e.g., "procrastinates on X after lunch")
- **Adaptive Notifications**: Adjustable aggressiveness based on user preferences
- **Global Accessibility**: Cmd+Shift+F hotkey works system-wide

The application prioritizes a minimal, distraction-free interface with keyboard shortcuts for all major functions, ensuring users can maintain focus while managing their productivity workflow.