# ChessMentor AI

This is the production-ready foundation for the ChessMentor AI SaaS application.

## Prerequisites
- Docker & Docker Compose
- Node.js (for local frontend development)
- Python 3.12 (for local backend development)

## Getting Started

1. **Clone and setup env vars**
   ```bash
   cp .env.example .env
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up --build
   ```

3. **Access the application**
   - Frontend: [http://localhost:3000](http://localhost:3000)
   - Backend API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
   - Backend Health: [http://localhost:8000/health](http://localhost:8000/health)

## Project Structure
- `frontend/`: Next.js 15, React 19, Tailwind v4
- `backend/`: FastAPI, SQLAlchemy, PostgreSQL
- `.github/`: GitHub Actions workflows
- `docker-compose.yml`: Local infrastructure orchestration
