# DocuMind

AI-powered document extraction and database insertion platform. Transform unstructured documents (PDFs, DOCX, images) into clean, query-ready database records using advanced LLMs.

## Project Structure

```
DocuMind/
├── client/          # Frontend React application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts (Auth, Extraction)
│   │   ├── pages/         # Page components
│   │   ├── lib/           # Utilities and API clients
│   │   └── types/         # TypeScript type definitions
│   ├── public/            # Static assets
│   └── package.json
│
└── server/          # Backend FastAPI server (Python)
    ├── src/
    │   ├── api/           # API route handlers
    │   ├── db/            # MongoDB (Motor) database layer
    │   ├── models/        # Pydantic schemas
    │   ├── services/      # Business logic (LLM, file processing)
    │   └── config.py      # Configuration settings
    ├── requirements.txt
    └── run.py             # Server entry point
```

## Features

### Frontend (Client)
- 🎨 Modern React + TypeScript + Vite
- 🎭 shadcn/ui component library
- 🔐 User authentication (Sign up, Login)
- 📄 Document upload and processing
- 🤖 AI-powered data extraction
- 📊 Data review and validation
- 💾 Database record management

### Backend (Server)
- 🚀 FastAPI + Python
- 🗄️ MongoDB with Motor (async)
- 🔒 Token-based authentication
- ✅ Input validation with Pydantic
- 🛡️ Password hashing
- 🤖 OpenAI/Anthropic LLM integration
- 📄 PDF, DOCX, and image processing
- 🌐 CORS enabled for frontend

## Getting Started

### Prerequisites

- Node.js (v18 or higher) - for frontend
- Python (v3.10 or higher) - for backend
- MongoDB (local installation or MongoDB Atlas)
- OpenAI or Anthropic API key

### Backend Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/documind
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

5. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. Navigate to the client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (optional, defaults are set):
```env
VITE_API_URL=http://localhost:3000/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create a new user account
- `POST /api/auth/login` - Login with email and password
- `GET /api/auth/me` - Get current user (requires authentication)
- `POST /api/auth/logout` - Logout (requires authentication)

### Health Check
- `GET /health` - Server health check

## Development

### Running Both Frontend and Backend

Open two terminal windows:

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

## Tech Stack

### Frontend
- React 18
- TypeScript
- Vite
- React Router
- TanStack Query
- shadcn/ui
- Tailwind CSS
- Zod (validation)
- React Hook Form

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JWT (jsonwebtoken)
- bcryptjs
- Zod (validation)

## Environment Variables

### Backend (.env)
- `PORT` - Server port (default: 3000)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRES_IN` - Token expiration time
- `CLIENT_URL` - Frontend URL for CORS

### Frontend (.env)
- `VITE_API_URL` - Backend API URL (default: http://localhost:3000/api)

## Security Notes

- Always use a strong `JWT_SECRET` in production
- Never commit `.env` files to version control
- Use HTTPS in production
- Consider implementing rate limiting
- Consider adding token refresh mechanism

## License

ISC

