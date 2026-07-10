"""
AI Feedback Engine — integrates with OpenAI API to generate rubric-based feedback.
Includes text extraction from PDF, DOCX, and TXT files.
Falls back to mock feedback when OpenAI API key is not configured.
"""

import os
import json
import sys

# Add parent directory so we can import from ai/
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ai.prompts import FEEDBACK_SYSTEM_PROMPT, FALLBACK_FEEDBACK, build_feedback_prompt


def extract_text_from_file(filepath):
    """
    Extract text content from uploaded files.
    Supports PDF, DOCX, TXT formats.
    Returns extracted text as a string.
    """
    if not os.path.exists(filepath):
        return "[File not found. Please re-upload your submission.]"
    
    ext = os.path.splitext(filepath)[1].lower()
    
    try:
        if ext == '.txt':
            with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                return f.read()
        
        elif ext == '.pdf':
            try:
                from PyPDF2 import PdfReader
                reader = PdfReader(filepath)
                text_parts = []
                for page in reader.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(page_text)
                return "\n".join(text_parts) if text_parts else "[PDF contained no extractable text]"
            except Exception as e:
                return f"[Error reading PDF: {str(e)}]"
        
        elif ext == '.docx':
            try:
                from docx import Document
                doc = Document(filepath)
                paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
                return "\n".join(paragraphs) if paragraphs else "[DOCX contained no text]"
            except Exception as e:
                return f"[Error reading DOCX: {str(e)}]"
        
        elif ext == '.zip':
            return "[ZIP file uploaded. Please extract and review individual files manually.]"
        
        else:
            return f"[Unsupported file format: {ext}]"
    
    except Exception as e:
        return f"[Error extracting text: {str(e)}]"


def generate_ai_feedback(assignment, rubrics, filepath, api_key=None, model='gpt-3.5-turbo'):
    """
    Generate AI-powered feedback for a student submission.
    
    Args:
        assignment: Assignment object or dict with title, description, max_marks, course
        rubrics: List of Rubric objects or dicts with criterion, weight, description
        filepath: Path to the uploaded submission file
        api_key: OpenAI API key (optional, falls back to env variable)
        model: OpenAI model to use
    
    Returns:
        dict: Structured feedback with strengths, improvements, missing_criteria,
              overall_score, and confidence. This is a SUGGESTION, not a final grade.
    """
    # Extract text from the submission file
    submission_text = extract_text_from_file(filepath)
    
    if submission_text.startswith("["):
        # Text extraction failed or returned a status message
        fallback = FALLBACK_FEEDBACK.copy()
        fallback['improvements'] = f"Could not extract text from submission. {submission_text}"
        return fallback
    
    # Build the prompt
    user_prompt = build_feedback_prompt(assignment, rubrics, submission_text)
    
    # Get API key
    key = api_key or os.environ.get('OPENAI_API_KEY', '')
    
    if not key:
        # Return mock feedback when no API key is configured
        return generate_mock_feedback(assignment, rubrics, submission_text)
    
    try:
        from openai import OpenAI
        client = OpenAI(api_key=key)
        
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": FEEDBACK_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )
        
        result_text = response.choices[0].message.content
        feedback = json.loads(result_text)
        
        # Validate required fields exist
        required_fields = ['overall_score', 'strengths', 'improvements', 'missing_criteria', 'confidence']
        for field in required_fields:
            if field not in feedback:
                feedback[field] = FALLBACK_FEEDBACK[field]
        
        # Ensure confidence is within bounds
        feedback['confidence'] = max(0.0, min(1.0, float(feedback.get('confidence', 0.5))))
        
        # Cap score at max marks
        max_marks = assignment.get('max_marks', 100) if isinstance(assignment, dict) else getattr(assignment, 'max_marks', 100)
        feedback['overall_score'] = min(float(feedback.get('overall_score', 0)), float(max_marks))
        
        return feedback
    
    except json.JSONDecodeError:
        fallback = FALLBACK_FEEDBACK.copy()
        fallback['improvements'] = "AI returned invalid response format. Please review manually."
        return fallback
    
    except Exception as e:
        fallback = FALLBACK_FEEDBACK.copy()
        fallback['improvements'] = f"AI feedback generation failed: {str(e)}. Please review manually."
        return fallback


def generate_mock_feedback(assignment, rubrics, submission_text):
    """
    Generate realistic mock feedback when OpenAI API key is not available.
    Useful for development and testing.
    """
    import random
    
    max_marks = assignment.get('max_marks', 100) if isinstance(assignment, dict) else getattr(assignment, 'max_marks', 100)
    
    # Analyze submission text for basic quality metrics
    word_count = len(submission_text.split())
    has_code = any(kw in submission_text.lower() for kw in ['def ', 'function ', 'class ', 'import ', 'var ', 'const ', '#include'])
    
    # Generate score based on content length and quality indicators
    base_score = min(max_marks, max(max_marks * 0.4, word_count / 10))
    score = round(min(max_marks, base_score + random.uniform(-5, 15)), 1)
    
    strengths_options = [
        "The submission demonstrates a clear understanding of the core concepts.",
        "Good use of structured formatting and organization throughout the work.",
        "The student shows analytical thinking in approaching the problem.",
        "Code is well-documented with meaningful variable names." if has_code else "Writing is clear and well-articulated.",
        "The submission addresses most of the key requirements outlined in the assignment.",
        "Demonstrates strong problem-solving methodology with logical reasoning.",
    ]
    
    improvements_options = [
        "Consider adding more detailed explanations for complex concepts.",
        "Some sections could benefit from additional examples or evidence.",
        "Error handling could be more robust throughout the submission." if has_code else "Arguments could be supported with more citations.",
        "The conclusion could be strengthened with a summary of key findings.",
        "Consider edge cases and boundary conditions in the analysis.",
        "More thorough testing and validation would strengthen the work." if has_code else "Deeper analysis of counterarguments would improve the work.",
    ]
    
    missing_options = [
        "Some rubric criteria were partially addressed but lacked depth.",
        "Additional coverage of theoretical foundations would be beneficial.",
        "The practical application component could be more thoroughly developed.",
    ]
    
    # Select random feedback items
    num_strengths = random.randint(2, 4)
    num_improvements = random.randint(2, 3)
    
    strengths = "\n".join(f"• {s}" for s in random.sample(strengths_options, min(num_strengths, len(strengths_options))))
    improvements = "\n".join(f"• {s}" for s in random.sample(improvements_options, min(num_improvements, len(improvements_options))))
    missing = "\n".join(f"• {s}" for s in random.sample(missing_options, min(2, len(missing_options))))
    
    return {
        "overall_score": score,
        "strengths": strengths,
        "improvements": improvements,
        "missing_criteria": missing,
        "confidence": round(random.uniform(0.65, 0.90), 2)
    }
