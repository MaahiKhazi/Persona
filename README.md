# Marketing AI Assistant

AI-powered marketing platform with individual-level personalization using Qdrant, Gemini, and Freepik.

## Overview

The Marketing AI Assistant is a comprehensive platform that:
- Builds individual personas using Qdrant vector database
- Generates personalized content using Gemini AI
- Creates personalized images using Gemini Imagen (Nano Banana)
- Provides market insights and recommendations
- Learns from user interactions to improve personalization

## Architecture

- **Backend**: FastAPI (Python) with Qdrant, Gemini API, and PostgreSQL
- **Frontend**: Next.js (React) with TypeScript and Tailwind CSS
- **Database**: PostgreSQL for relational data, Qdrant for vector storage
- **AI Services**: Google Gemini for text generation and embeddings, Imagen for image generation

## Prerequisites

- Docker and Docker Compose
- Gemini API key (from Google AI Studio)
- Optional: Freepik API key

## Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd qdrant-hackathon
   ```

2. **Set up environment variables**
   ```bash
   # Create .env file in root directory (optional, can use environment variables)
   export GEMINI_API_KEY=your-gemini-api-key
   export FREEPIK_API_KEY=your-freepik-api-key  # optional
   export SECRET_KEY=your-secret-key  # for production
   ```

3. **Start the application**
   ```bash
   # Option 1: Using startup script (Linux/Mac)
   ./start.sh
   
   # Option 2: Using startup script (Windows)
   start.bat
   
   # Option 3: Using docker-compose directly
   docker-compose up --build
   
   # Option 4: Using Makefile
   make build
   make up
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs
   - Qdrant Dashboard: http://localhost:6333/dashboard

### Using Makefile Commands

```bash
make help          # Show all available commands
make build         # Build all Docker images
make up            # Start all services
make down          # Stop all services
make logs          # View logs from all services
make test          # Run all tests
make clean         # Remove all containers and volumes
```

### Production Deployment

For production deployment, use the production docker-compose file:

```bash
# Set production environment variables
export GEMINI_API_KEY=your-key
export SECRET_KEY=your-secret-key
export POSTGRES_PASSWORD=secure-password
export NEXT_PUBLIC_API_URL=https://your-api-domain.com

# Build and start production services
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
```

## Project Structure

```
.
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/           # API routes
│   │   ├── core/          # Core services (Qdrant, Gemini, etc.)
│   │   ├── models/        # Database models
│   │   ├── schemas/       # Pydantic schemas
│   │   └── services/      # Business logic
│   ├── test/              # Backend tests
│   └── requirements.txt
├── frontend/              # Next.js frontend
│   ├── components/        # React components
│   ├── lib/              # API client
│   ├── pages/            # Next.js pages
│   └── types/            # TypeScript types
├── docker-compose.yml     # Docker orchestration
└── README.md
```

## Features

### 1. Persona Management
- Create individual personas for each user
- Track interactions and build preference profiles
- Generate insights based on behavior patterns

### 2. Content Generation
- Generate personalized text content using Gemini
- Create personalized images using Gemini Imagen
- Fallback to Freepik for stock images if needed
- Support for multiple content types (email, social, blog, ads)

### 3. Insights Dashboard
- Market insights and trends
- Persona-specific insights
- Recommendations for content strategy

## API Endpoints

### Personas
- `POST /api/v1/personas` - Create a persona
- `GET /api/v1/personas/{id}` - Get persona details
- `POST /api/v1/personas/{id}/interactions` - Add interaction
- `GET /api/v1/personas/{id}/insights` - Get persona insights

### Content
- `POST /api/v1/content/generate` - Generate personalized content
- `GET /api/v1/content/history` - Get content history

### Insights
- `POST /api/v1/insights/generate` - Generate insights
- `GET /api/v1/insights` - Get insights list

### Freepik API Integration
Based on [Freepik API Examples](https://github.com/freepik-company/ai-agents-hackathon):
- `GET /api/v1/freepik/resources/search` - Search stock resources (vectors, photos, etc.)
- `GET /api/v1/freepik/resources/{id}` - Get resource details
- `GET /api/v1/freepik/resources/{id}/download` - Download resource
- `GET /api/v1/freepik/resources/{id}/formats` - Get available download formats
- `GET /api/v1/freepik/icons/search` - Search icons
- `GET /api/v1/freepik/icons/{id}/download` - Download icon

## Development

### Backend Development
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

### Running Tests
```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

## Environment Variables

### Backend (.env)
```
QDRANT_URL=http://qdrant:6333
GEMINI_API_KEY=your-key-here
FREEPIK_API_KEY=your-key-here (optional)
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/marketing_ai
SECRET_KEY=your-secret-key
```

### Frontend (.env)
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Docker Services

- **postgres**: PostgreSQL database
- **qdrant**: Qdrant vector database
- **backend**: FastAPI application
- **frontend**: Next.js application

## Testing

Tests follow Gherkin format (Given/When/Then) for traceability:
- Unit tests with Chai assertions
- Integration tests separated from unit tests
- Coverage thresholds: ≥85% statements/lines/functions, ≥80% branches

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests following the Gherkin format
5. Submit a pull request

