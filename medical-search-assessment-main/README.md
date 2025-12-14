# Medical Literature Search Assessment

## Time: 3 hours

## Overview

Build a medical literature search platform that allows clinicians to:
1. **Search** through ~25,000 PubMed articles with a beautiful, intuitive interface
2. **Organize** findings into collections for different research topics or patient cases
3. **Manage** their collections with smooth CRUD operations

**This is a frontend-focused role** - we want to see exceptional UX/UI skills, thoughtful component design, and polished interactions. Backend capabilities matter, but great user experience is the priority.

---

## Important: AI Tool Usage

You are strongly encouraged to use AI assistants (Claude, ChatGPT, Gemini, Copilot, Cursor, etc.) throughout this assessment.
Note that Gemini CLI provide 60 requests/min and 1,000 requests/day with personal Google account.

### What We Evaluate

| Category | Weight | Focus |
|----------|--------|-------|
| **UX/UI & Design Polish** | 40% | Interface quality, responsiveness, interactions, accessibility |
| **AI Collaboration & Prompting** | 25% | Quality of prompts, iteration, knowing when to push back |
| **Frontend Architecture** | 20% | Component structure, state management, performance |
| **Full-Stack Capabilities** | 15% | API design, data handling, search implementation |

### You MUST Submit

1. Working code repository
2. Exported AI conversation history (screenshots, PDF export, or copy-paste)
3. Completed `DECISION_LOG.md` documenting your key choices

> **We care as much about how you work with AI as the final result.**

---

### The Dataset

- **File**: `data/pubmed_articles.jsonl` (provided separately)
- **Size**: ~25,000 medical articles
- **Format**: JSON Lines (one JSON object per line)
- **Sample**: `data/sample_articles.jsonl` contains 50 articles for quick testing
- **Demo Questions**: `data/demo_questions.json` contains 5 test queries

---

## Requirements

### Must Have (Core - Focus Here First)

#### 1. Search Interface & Results Display
**This is where we want to see your frontend skills shine:**

- **Search UX**
  - Clean, prominent search interface
  - Real-time search or clear submit action
  - Loading states that feel responsive
  - Handle empty states gracefully

- **Results Display**
  - Clear, scannable article cards/list items
  - Show: Title, authors, journal, year, abstract (truncated or expandable)
  - Visual relevance indication (score, highlighting, ordering)
  - Smooth pagination or infinite scroll

- **Article Detail View**
  - Expandable cards OR modal/side panel for full details
  - Proper citation formatting
  - Link to DOI/PubMed when available
  - Easy way to add to collections

- **Search Implementation**
  - Handle the full 25K dataset efficiently
  - **Search approach is your choice**: keyword search, full-text search, MongoDB text indexes, or any approach you prefer
  - Backend performance matters, but UX comes first

#### 2. Collections Management (CRUD Operations)
**Show us thoughtful data management UX:**

- **Collections List**
  - View all collections with article counts
  - Create new collections
  - Delete collections
  - Visual indication of which collections an article belongs to

- **Collection Details**
  - View articles in a collection
  - Remove articles from collection
  - Rename collection
  - Empty state when collection has no articles

- **Add to Collection Flow**
  - Quick-add from search results
  - Add to multiple collections at once
  - Create new collection on-the-fly while adding

- **Visual Polish**
  - Smooth transitions and animations
  - Optimistic UI updates
  - Clear success/error feedback

#### 3. Filters & Refinement
- Filter by publication year (range slider or checkboxes)
- Filter by journal name
- Clear active filters easily
- Show result counts as filters change

### Should Have (Polish & Completeness)

4. **Responsive Design** - Works beautifully on mobile, tablet, desktop
5. **Loading States** - Skeletons, spinners or progress indicators throughout
6. **Error Handling** - Network errors, empty states, validation feedback
7. **Accessibility** - Keyboard navigation, ARIA labels, focus management

### Nice to Have (If Time Permits)

8. **AI-Generated Summary** - Synthesize findings from top results with citations
9. **Search Suggestions** - Autocomplete or recent searches
10. **Export Collections** - Download as formatted citations (BibTeX, APA, etc.)
11. **Sort Options** - By relevance, date
12. **Dark Mode** - Theme toggle

---

## Tech Stack

### Recommended (but not required)

- **Backend**: Python with FastAPI
- **Database**: MongoDB (provided via Docker)
- **Frontend**: React (JavaScript or TypeScript)
- **Package Manager**: uv (for Python)

### You May Use Alternatives

If you're more comfortable with a different stack, you can use it. 
Document your choice in `DECISION_LOG.md`.

---

## Getting Started

### 0. Requirements
Docker desktop. For Mac:
```bash
brew install --cask docker
```

### 1. Start MongoDB with Data (One Command!)

```bash
docker compose up
```

This automatically:
- **Starts MongoDB** at `localhost:27017`
- **Loads the dataset** into two collections:
  - `pubmed_articles` - All ~25K articles
  - `sample_articles` - 50 sample articles for quick testing
- **Creates indexes** for efficient searching
- **Starts Mongo Express** (DB admin UI) at `http://localhost:8081` (admin/admin)

### 2. Build Your Application

Set up your backend and frontend however you prefer.
Document your setup in `DECISION_LOG.md`.

**Suggested approach:**
```bash
# Backend (example with FastAPI + uv)
mkdir backend && cd backend
uv init
uv add fastapi uvicorn pymongo pydantic python-dotenv
# ... create your app

# Frontend (example with React + Vite)
npm create vite@latest frontend -- --template react-ts
cd frontend && npm install
# ... create your app
```

### 3. Connect to MongoDB

Your backend should connect to:
- **Host**: `localhost:27017`
- **Database**: `medical_search`
- **Collections**: `pubmed_articles`, `sample_articles`

Start with `sample_articles` (50 items) for quick development, then switch to `pubmed_articles` for the full dataset.

---

## What's Provided

```
medical-search-assessment/
├── README.md                    # This file
├── DECISION_LOG.md              # Fill this in as you work
├── docker-compose.yml           # MongoDB + Mongo Express
└── scripts/
    ├── load_data.py             # Load data to mongo - automatically on docker compose up.
└── data/
    ├── README.md                # Data format documentation
    └── sample_articles.jsonl    # 50 sample articles for testing
    └── pubmed_articles.jsonl    # Full dataset with ~25K articles
```

**You create everything else.** We want to see how you structure a project.

---

## Evaluation Criteria Details

### 1. UX/UI & Design Polish (40%)

**What makes an excellent submission:**

| Aspect | Good | Excellent |
|--------|------|-----------|
| **Visual Design** | Clean, organized layout | Polished, professional design with attention to spacing, typography, colors |
| **Interactions** | Standard components work | Smooth animations, hover states, loading transitions that feel native |
| **Responsiveness** | Works on desktop and mobile | Adapts beautifully across all screen sizes with mobile-first thinking |
| **User Flow** | Core actions are possible | Intuitive flows with minimal clicks, clear calls-to-action, smart defaults |
| **Details** | Functional states | Empty states, error states, success feedback, skeleton loaders |
| **Accessibility** | Semantic HTML | ARIA labels, keyboard navigation, focus management |

### 2. AI Collaboration (25%)

**What we look for in your conversation history:**

| Aspect | Good | Excellent |
|--------|------|-----------|
| Context | Includes requirements | Frontend constraints, performance needs, UX considerations |
| Iteration | Asks for changes | Challenges assumptions, asks for alternatives, refines UX details |
| Critical thinking | Spots obvious issues | Questions component structure, asks "what if user does X?" |

### 3. Frontend Architecture (20%)

**Component structure, state management, performance:**
- Clear component hierarchy and separation of concerns
- Appropriate state management (Context, Zustand, Redux, or props)
- Performance considerations (memoization, virtualization for long lists)
- Clean, readable code with TypeScript (if used)
- Reusable components and consistent patterns

### 4. Full-Stack Capabilities (15%)

**Backend competence matters, but it's not the focus:**
- Clean API design (RESTful or GraphQL)
- Efficient data loading (pagination, filtering)
- Proper error handling
- MongoDB usage and indexing
- Search implementation that works

---

## Submission Checklist

Before submitting, ensure you have:

- [ ] **Polished search interface** that feels responsive and intuitive
- [ ] **Collections CRUD** with smooth UX (create, view, edit, delete, add/remove articles)
- [ ] **Responsive design** that works on mobile, tablet, and desktop
- [ ] **Loading and error states** throughout the application
- [ ] `DECISION_LOG.md` completed with:
  - [ ] Frontend architecture and component structure
  - [ ] UX decisions and tradeoffs
  - [ ] Tech stack choices
  - [ ] Search implementation approach
- [ ] **AI conversation history** exported
- [ ] **Clear setup instructions** in your README
- [ ] **Application runs** (document how to start it)
- [ ] Works with the full 25K dataset (test it!)

---

## Tips

1. **Start with design**: Sketch out your UI/UX before coding (paper, Figma, or just HTML mockup)
2. **Use a component library**: Material-UI, Ant Design, or Shadcn can save time - focus on UX, not CSS from scratch
3. **Test with sample data first**: Use `sample_articles` (50 items) for quick iteration
4. **Test with full dataset early**: Switch to `pubmed_articles` (25K) early to catch performance issues
5. **Polish as you go**: Small animations and loading states are easier to add incrementally
6. **Mobile matters**: Test on mobile viewport frequently, not just at the end

---

## Questions?

If requirements are unclear, document your assumptions in `DECISION_LOG.md` and proceed. 
In a real job, you'd ask - here, show us how you handle ambiguity.

---

Good luck!
