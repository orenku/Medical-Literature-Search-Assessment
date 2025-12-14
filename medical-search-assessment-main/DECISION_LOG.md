# Decision Log

> **This document is a critical part of your assessment.**
> We want to understand your thinking process, not just see working code.

Document your key technical decisions below. 
Be honest about tradeoffs and limitations.

---

## Candidate Information

- **Name**: 
- **Date**: 
- **AI Tools Used**: (e.g., Claude, ChatGPT, Cursor, Copilot, Gemini)

---

## Decision 1: Project Structure & Tech Stack

### Chosen Stack
- **Frontend**:
- **Backend**:
- **Database**: MongoDB (suggested)
- **UI Library**: (Material-UI, Ant Design, Shadcn, custom CSS?)
- **State Management**:
- **Other tools/libraries**:

### Why This Stack?
[Explain your reasoning - familiarity, performance, developer experience, etc.]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

---

## Decision 2: UX/UI Design Approach

### Design Philosophy
[What were your guiding principles? Medical users, speed, clarity, etc.]

### Component Library Choice
[Did you use a UI library? Why or why not?]

### Key UX Decisions

**Search Interface**:
- [How did you design the search experience?]

**Results Display**:
- [Cards? List? Table? Why?]

**Collections Management**:
- [How did you make CRUD operations feel smooth?]

**Responsive Strategy**:
- [Mobile-first? Breakpoints? Progressive enhancement?]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

---

## Decision 3: Frontend Architecture

### Component Structure
[High-level overview of your component hierarchy and explanation for it]

### State Management Approach
[How did you manage state? Context, Zustand, Redux, props drilling? Why?]

### Performance Optimizations
[Memoization? Virtualization for long lists? Lazy loading?]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

---

## Decision 4: Search Implementation

### The Challenge
How do you search across 25K articles efficiently?

### Search Approach Chosen
[MongoDB text search? Full-text indexes? Client-side filtering? Hybrid?]

### Why This Approach?
- **Pros**:
- **Cons**:
- **Tradeoffs**:

### Backend Implementation
[API endpoints, query handling, pagination]

### Frontend Integration
[How does the UI trigger searches? Debouncing? Loading states?]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

### Potential Issues/Limitations
[What could go wrong with this approach at scale?]

---

## Decision 5: Collections CRUD Operations

### Data Model
[How do you store collections? Separate MongoDB collection? Embedded in articles?]

### CRUD Flow Design

**Create**:
- [Modal? Inline? Form validation?]

**Read**:
- [How do you display collections and their articles?]

**Update**:
- [Inline editing? Modal? Auto-save?]

**Delete**:
- [Confirmation? Soft delete? Cascade?]

**Add/Remove Articles**:
- [Dropdown from search results? Drag and drop? Checkboxes?]

### UX Polish
[Optimistic updates? Animations? Error recovery?]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

---

## Decision 6: API Design

### Design Decisions
[RESTful? GraphQL? Pagination strategy? Error responses?]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

---

## Decision 7: (Optional) AI Summarization

**Did you implement AI summarization?** [ ] Yes  [ ] No

If yes:

### LLM Provider Chosen
[Claude, OpenAI, etc. and why]

### Implementation Approach
[How did you integrate it? Prompt design? Citation handling?]

### AI Assistance
- **Key prompts I used**:
- **What I modified from AI suggestions**:

---

## Issues Caught During Code Review

List problems you identified in AI-generated code and how you fixed them:

| Location | AI Generated | Problem Identified | Fix Applied |
|----------|--------------|-------------------|-------------|
| | | | |
| | | | |
| | | | |

---

## Security Considerations

What security aspects did you consider?

- [ ] Authentication
- [ ] Input validation/sanitization
- [ ] No sensitive data in responses
- [ ] Rate limiting
- [ ] Error messages don't leak information
- [ ] Other: 

Notes:

---

## Performance Considerations

What performance aspects did you consider?

- [ ] Database indexing
- [ ] Pagination for large results
- [ ] Caching strategy
- [ ] Async operations where appropriate
- [ ] Other: 

Notes:

---

## Time Log

| Phase | Time Spent | Notes |
|-------|------------|-------|
| Reading requirements & planning | | |
| Design/UX sketching | | |
| Project setup & structure | | |
| Frontend architecture setup | | |
| Search UI & implementation | | |
| Collections CRUD UI | | |
| Responsive design & polish | | |
| Backend API development | | |
| Integration & testing | | |
| AI summarization (optional) | | |
| Documentation | | |
| **Total** | | |

---

## Reflection

### What went well?

### What would you do differently with more time?

### What questions would you ask in a real project?

### Biggest technical challenge and how you solved it?

---

## How to Run My Application

```bash
# Step-by-step instructions to run your app
```

---

## AI Conversation Summary

Briefly summarize how you used AI throughout the assessment:

1. **Project setup**: 
2. **Implementation**: 
3. **Debugging**: 
4. **Most valuable AI interaction**: 
5. **Where AI was least helpful**: 

---

> **Remember**: Attach your full AI conversation history along with this document.
