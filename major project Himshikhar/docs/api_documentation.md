# API Documentation — AI Assignment Feedback Platform

## Base URL

```
http://localhost:5000/api
```

## Authentication

All endpoints (except `/login` and `/register`) require a JWT token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

---

## Endpoints

### Authentication

#### POST `/api/register`
Create a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "student"  // student | instructor | admin
}
```

**Response (201):**
```json
{
  "message": "Registration successful",
  "user": { "id": 1, "name": "John Doe", "email": "john@example.com", "role": "student" },
  "access_token": "eyJ..."
}
```

---

#### POST `/api/login`
Authenticate and receive a JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "user": { "id": 1, "name": "John Doe", "email": "john@example.com", "role": "student" },
  "access_token": "eyJ..."
}
```

---

### Assignments

#### GET `/api/assignments`
Get all assignments. Optional query: `?course=CS201`

#### GET `/api/assignments/:id`
Get a single assignment with rubrics.

#### POST `/api/assignments`
Create assignment (instructor/admin). Body: `{ title, description, course, due_date, max_marks }`

#### PUT `/api/assignments/:id`
Update assignment (instructor/admin).

#### DELETE `/api/assignments/:id`
Delete assignment (instructor/admin).

---

### Rubrics

#### GET `/api/rubrics`
Get rubrics. Optional query: `?assignment_id=1`

#### POST `/api/rubrics`
Create a single rubric criterion. Body: `{ assignment_id, criterion, weight, description }`

#### POST `/api/rubrics/batch`
Create multiple criteria. Body: `{ assignment_id, rubrics: [{ criterion, weight, description }] }`

#### PUT `/api/rubrics/:id`
Update a rubric criterion (instructor/admin).

#### DELETE `/api/rubrics/:id`
Delete a rubric criterion (instructor/admin).

---

### Submissions

#### GET `/api/submissions`
Get submissions. Students see their own; instructors see all. Optional: `?assignment_id=1`

#### GET `/api/submissions/:id`
Get a single submission.

#### POST `/api/submissions`
Upload a submission. **Multipart form data:**
- `file`: The uploaded file (PDF, DOCX, TXT, ZIP; max 16MB)
- `assignment_id`: Integer

#### GET `/api/submissions/:id/download`
Download the submitted file.

---

### Feedback

#### POST `/api/feedback/generate`
Generate AI feedback for a submission (instructor/admin only).
Body: `{ submission_id }`

**Important:** AI provides suggestions only. Does NOT assign final grades.

#### GET `/api/feedback/:id`
Get feedback by ID. Students can only see published feedback.

#### GET `/api/feedback/submission/:submission_id`
Get feedback for a specific submission.

#### PUT `/api/feedback/:id`
Edit feedback content (instructor/admin). Body: `{ strengths, improvements, missing_criteria, overall_score, instructor_notes }`

#### PUT `/api/feedback/approve`
Approve feedback (instructor/admin). Body: `{ feedback_id, instructor_notes? }`

#### PUT `/api/feedback/publish`
Publish approved feedback to student. Body: `{ feedback_id }`
Feedback must be approved before publishing.

---

### Analytics

#### GET `/api/analytics`
Get comprehensive analytics (instructor/admin). Returns overview, submission status, score distribution, common issues, timeline.

#### GET `/api/analytics/assignment/:id`
Get analytics for a specific assignment.

---

### Admin

#### GET `/api/admin/users`
Get all users (admin only). Optional: `?role=student`

#### PUT `/api/admin/users/:id`
Update user details/role (admin only).

#### DELETE `/api/admin/users/:id`
Delete a user (admin only).

#### GET `/api/admin/stats`
Get system statistics (admin only).

#### GET `/api/admin/logs`
Get activity logs (admin only).

---

### Courses

#### GET `/api/courses`
Get all courses.

#### POST `/api/courses`
Create course (instructor/admin). Body: `{ name, code, description }`

#### PUT `/api/courses/:id`
Update course.

#### DELETE `/api/courses/:id`
Delete course (admin only).

---

## Error Responses

All errors follow this format:
```json
{
  "error": "Description of what went wrong"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Unauthorized / invalid token |
| 403 | Forbidden / insufficient permissions |
| 404 | Resource not found |
| 409 | Conflict (duplicate) |
