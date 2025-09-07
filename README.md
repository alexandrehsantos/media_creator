# Media Creator - AI-Powered Video Generation System

A comprehensive video generation platform that automatically creates videos from themes, with AI-powered research, script generation, narration, and publishing capabilities.

## Features

- **Automated Research**: Web scraping and content aggregation based on themes
- **AI Script Generation**: LLM-powered script creation with citations
- **Text-to-Speech**: Multi-language narration support
- **Video Composition**: Automated video rendering with subtitles
- **Multi-Platform Publishing**: YouTube, Instagram, TikTok support
- **Clean Architecture**: Domain-driven design with SOLID principles

## Tech Stack

- **Backend**: NestJS, TypeScript, Prisma
- **Frontend**: React, Vite, TypeScript
- **Queue**: BullMQ, Redis
- **Database**: PostgreSQL
- **Storage**: MinIO (S3-compatible)
- **Container**: Docker, Docker Compose
- **CI/CD**: GitHub Actions

## Getting Started

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- Make (optional)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/media_creator.git
cd media_creator
```

2. Copy environment variables:
```bash
cp backend/.env.example backend/.env
```

3. Install dependencies:
```bash
make install
```

4. Start services:
```bash
make up
```

### Development

Run in development mode:
```bash
make dev
```

### API Documentation

Once running, access Swagger documentation at:
```
http://localhost:3000/api
```

### Queue Dashboard

Monitor job queues at:
```
http://localhost:3001
```

## Architecture

The project follows Clean Architecture principles:

```
backend/
├── src/
│   ├── domain/          # Business entities and rules
│   ├── application/     # Use cases and business logic
│   ├── infrastructure/  # External services and adapters
│   └── presentation/    # Controllers and API layer
```

## Testing

Run tests:
```bash
make test
```

## Deployment

Build production images:
```bash
make build
```

Deploy:
```bash
make deploy
```

## License

MIT