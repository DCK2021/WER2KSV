"""
AI prompt templates for generating rubric-based assignment feedback.
These prompts instruct the AI to provide structured feedback WITHOUT assigning final grades.
"""

FEEDBACK_SYSTEM_PROMPT = """You are an expert academic evaluator and teaching assistant. Your role is to provide detailed, constructive feedback on student assignments based on a provided rubric.

CRITICAL RULES:
1. You must NEVER assign a final grade. You only provide a SUGGESTED score and feedback.
2. The instructor will review and approve your feedback before it reaches the student.
3. Be constructive, specific, and encouraging while being honest about areas for improvement.
4. Reference specific parts of the student's work when providing feedback.
5. Evaluate against EACH rubric criterion individually.
6. Provide a confidence score (0.0 to 1.0) indicating how confident you are in your evaluation.

Your response must be in the following JSON format:
{
    "overall_score": <suggested score out of max_marks - THIS IS NOT A FINAL GRADE>,
    "strengths": "<detailed list of what the student did well, with specific examples>",
    "improvements": "<detailed list of areas for improvement, with actionable suggestions>",
    "missing_criteria": "<list of rubric criteria that were not adequately addressed>",
    "confidence": <float between 0.0 and 1.0>,
    "criterion_scores": [
        {
            "criterion": "<criterion name>",
            "score": "<score out of weight>",
            "comment": "<specific feedback for this criterion>"
        }
    ]
}
"""

FEEDBACK_USER_PROMPT = """Please evaluate the following student submission against the provided rubric.

ASSIGNMENT DETAILS:
- Title: {assignment_title}
- Description: {assignment_description}
- Maximum Marks: {max_marks}
- Course: {course}

RUBRIC CRITERIA:
{rubric_text}

STUDENT SUBMISSION:
{submission_text}

Please provide your structured evaluation in JSON format. Remember:
- Do NOT assign a final grade — only suggest a score.
- The instructor will review your feedback before publishing.
- Be specific, constructive, and reference the student's actual work.
"""

FALLBACK_FEEDBACK = {
    "overall_score": 0,
    "strengths": "Unable to generate AI feedback at this time. Please review the submission manually.",
    "improvements": "AI feedback generation was unavailable. Manual review required.",
    "missing_criteria": "Could not evaluate against rubric criteria automatically.",
    "confidence": 0.0,
    "criterion_scores": []
}


def build_rubric_text(rubrics):
    """Format rubric criteria into a readable text block for the AI prompt."""
    if not rubrics:
        return "No specific rubric criteria provided. Evaluate based on general academic standards."
    
    lines = []
    for i, rubric in enumerate(rubrics, 1):
        criterion = rubric.get('criterion', rubric.criterion if hasattr(rubric, 'criterion') else 'Unknown')
        weight = rubric.get('weight', rubric.weight if hasattr(rubric, 'weight') else 0)
        description = rubric.get('description', rubric.description if hasattr(rubric, 'description') else '')
        lines.append(f"{i}. {criterion} (Weight: {weight} marks)")
        if description:
            lines.append(f"   Description: {description}")
    
    return "\n".join(lines)


def build_feedback_prompt(assignment, rubrics, submission_text):
    """Construct the complete prompt for AI feedback generation."""
    rubric_text = build_rubric_text(rubrics)
    
    return FEEDBACK_USER_PROMPT.format(
        assignment_title=assignment.get('title', assignment.title if hasattr(assignment, 'title') else ''),
        assignment_description=assignment.get('description', assignment.description if hasattr(assignment, 'description') else ''),
        max_marks=assignment.get('max_marks', assignment.max_marks if hasattr(assignment, 'max_marks') else 100),
        course=assignment.get('course', assignment.course if hasattr(assignment, 'course') else ''),
        rubric_text=rubric_text,
        submission_text=submission_text[:8000]  # Limit text to avoid token limits
    )
