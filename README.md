# Medical Search App

A Next.js application for searching medical articles from a MongoDB database.

## Features

- **User Authentication**: Simple login system with JWT tokens
- **Article Search**: Search through medical articles stored in MongoDB
- **Scrollable Results**: Search bar stays fixed at the top while results scroll below
- **MongoDB Integration**: Connects to MongoDB at `localhost:27017`

## Prerequisites

- Node.js 18+ installed
- MongoDB running (via Docker Compose in the `medical-search-assessment-main` directory)

## Setup Instructions

### 1. Start MongoDB

First, make sure MongoDB is running with the data loaded:

```bash
cd medical-search-assessment-main
docker compose up
```

This will:
- Start MongoDB at `localhost:27017`
- Load the `sample_articles` collection into the `medical_search` database
- Start Mongo Express at `http://localhost:8081` (admin/admin)

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

The `.env.local` file has been created with the following defaults:
- `MONGODB_URI=mongodb://localhost:27017`
- `MONGODB_DB=medical_search`
- `JWT_SECRET=your-secret-key-change-this-in-production`

**Note**: Change the `JWT_SECRET` in production!

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Login**: Enter any email and password (demo mode - accepts any credentials)
2. **Search**: After login, you'll be redirected to the search page
3. **Search Articles**: Enter a search query in the text box and click "Search"
4. **View Results**: Scroll through the results below the search bar
5. **Logout**: Click the "Logout" button to return to the login page

## Project Structure

```
medic/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   └── login/
│   │   │       └── route.js      # Login API endpoint
│   │   └── search/
│   │       └── route.js           # Search API endpoint
│   ├── search/
│   │   └── page.js                # Search page
│   ├── layout.js                  # Root layout
│   ├── page.js                    # Login page
│   └── globals.css                # Global styles
├── components/
│   └── SearchResults.js           # Search results component
├── lib/
│   └── mongodb.js                 # MongoDB connection utility
├── package.json
├── next.config.js
└── .env.local
```

## API Endpoints

### POST `/api/auth/login`
Authenticates a user and returns a JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt-token-here",
  "email": "user@example.com"
}
```

### POST `/api/search`
Searches for articles in the MongoDB collection.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Request Body:**
```json
{
  "query": "diabetes treatment"
}
```

**Response:**
```json
{
  "results": [
    {
      "pmid": "12345678",
      "title": "Article Title",
      "abstract": "Article abstract...",
      "authors": "Author1, Author2",
      "journal": "Journal Name",
      "year": 2024,
      "doi": "10.1234/example"
    }
  ]
}
```

## Database Connection

The app connects to:
- **Host**: `localhost:27017`
- **Database**: `medical_search`
- **Collection**: `sample_articles`

## Notes

- The login system currently accepts any email/password combination for demo purposes
- Search uses regex matching on title, abstract, authors, and journal fields
- Results are limited to 100 articles per search
- The search bar and button remain fixed at the top while results scroll

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

