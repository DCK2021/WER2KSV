"""
Feedback routes — AI feedback generation, editing, approval, and publishing.
AI provides suggestions only — instructors must approve before publishing.
"""

import os
import sys
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Feedback, Submission, Assignment, Rubric, User

# Add project root for AI module import
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

feedback_bp = Blueprint('feedback', __name__)


@feedback_bp.route('/feedback/generate', methods=['POST'])
@jwt_required()
def generate_feedback():
    """
    Generate AI feedback for a submission.
    Only instructors/admins can trigger AI feedback generation.
    AI provides suggestions only — does NOT assign final grades.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can generate feedback'}), 403
    
    data = request.get_json()
    submission_id = data.get('submission_id')
    
    if not submission_id:
        return jsonify({'error': 'submission_id is required'}), 400
    
    # Get the submission
    submission = Submission.query.get(submission_id)
    if not submission:
        return jsonify({'error': 'Submission not found'}), 404
    
    # Check if feedback already exists
    existing_feedback = Feedback.query.filter_by(submission_id=submission_id).first()
    if existing_feedback:
        return jsonify({
            'error': 'Feedback already exists for this submission. Use the edit endpoint to modify.',
            'feedback': existing_feedback.to_dict()
        }), 409
    
    # Get the assignment and rubrics
    assignment = Assignment.query.get(submission.assignment_id)
    if not assignment:
        return jsonify({'error': 'Associated assignment not found'}), 404
    
    rubrics = Rubric.query.filter_by(assignment_id=assignment.id).all()
    
    # Import and run AI feedback engine
    try:
        from ai.feedback_engine import generate_ai_feedback
        
        api_key = current_app.config.get('OPENAI_API_KEY', '')
        model = current_app.config.get('OPENAI_MODEL', 'gpt-3.5-turbo')
        
        ai_result = generate_ai_feedback(
            assignment=assignment,
            rubrics=rubrics,
            filepath=submission.filepath,
            api_key=api_key,
            model=model
        )
    except Exception as e:
        ai_result = {
            'overall_score': 0,
            'strengths': 'AI feedback generation encountered an error.',
            'improvements': f'Error: {str(e)}. Please review the submission manually.',
            'missing_criteria': 'Could not evaluate automatically.',
            'confidence': 0.0
        }
    
    # Create feedback record — NOT approved or published by default
    feedback = Feedback(
        submission_id=submission_id,
        overall_score=ai_result.get('overall_score', 0),
        strengths=ai_result.get('strengths', ''),
        improvements=ai_result.get('improvements', ''),
        missing_criteria=ai_result.get('missing_criteria', ''),
        confidence=ai_result.get('confidence', 0.0),
        approved=False,   # Requires instructor approval
        published=False   # Not visible to students until published
    )
    
    db.session.add(feedback)
    
    # Update submission status
    submission.status = 'reviewed'
    
    db.session.commit()
    
    return jsonify({
        'message': 'AI feedback generated successfully. Awaiting instructor approval.',
        'feedback': feedback.to_dict()
    }), 201


@feedback_bp.route('/feedback/<int:feedback_id>', methods=['GET'])
@jwt_required()
def get_feedback(feedback_id):
    """
    Get feedback by ID.
    Students can only see published feedback for their own submissions.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    feedback = Feedback.query.get(feedback_id)
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    # Students can only see their own published feedback
    if user.role == 'student':
        submission = Submission.query.get(feedback.submission_id)
        if submission.student_id != user.id:
            return jsonify({'error': 'Access denied'}), 403
        if not feedback.published:
            return jsonify({'error': 'Feedback has not been published yet'}), 403
    
    return jsonify({'feedback': feedback.to_dict()}), 200


@feedback_bp.route('/feedback/submission/<int:submission_id>', methods=['GET'])
@jwt_required()
def get_feedback_by_submission(submission_id):
    """Get feedback for a specific submission."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    submission = Submission.query.get(submission_id)
    if not submission:
        return jsonify({'error': 'Submission not found'}), 404
    
    # Students can only see their own feedback
    if user.role == 'student' and submission.student_id != user.id:
        return jsonify({'error': 'Access denied'}), 403
    
    feedback = Feedback.query.filter_by(submission_id=submission_id).first()
    if not feedback:
        return jsonify({'error': 'No feedback generated yet'}), 404
    
    # Students can only see published feedback
    if user.role == 'student' and not feedback.published:
        return jsonify({'error': 'Feedback has not been published yet'}), 403
    
    return jsonify({'feedback': feedback.to_dict()}), 200


@feedback_bp.route('/feedback/<int:feedback_id>', methods=['PUT'])
@jwt_required()
def edit_feedback(feedback_id):
    """
    Edit AI-generated feedback (instructor/admin only).
    Allows instructors to modify before approval.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can edit feedback'}), 403
    
    feedback = Feedback.query.get(feedback_id)
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    data = request.get_json()
    
    if 'overall_score' in data:
        feedback.overall_score = float(data['overall_score'])
    if 'strengths' in data:
        feedback.strengths = data['strengths']
    if 'improvements' in data:
        feedback.improvements = data['improvements']
    if 'missing_criteria' in data:
        feedback.missing_criteria = data['missing_criteria']
    if 'instructor_notes' in data:
        feedback.instructor_notes = data['instructor_notes']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Feedback updated',
        'feedback': feedback.to_dict()
    }), 200


@feedback_bp.route('/feedback/approve', methods=['PUT'])
@jwt_required()
def approve_feedback():
    """
    Approve AI-generated feedback (instructor/admin only).
    This marks the feedback as reviewed by an instructor.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can approve feedback'}), 403
    
    data = request.get_json()
    feedback_id = data.get('feedback_id')
    
    if not feedback_id:
        return jsonify({'error': 'feedback_id is required'}), 400
    
    feedback = Feedback.query.get(feedback_id)
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    feedback.approved = True
    
    # Optionally add instructor notes
    if data.get('instructor_notes'):
        feedback.instructor_notes = data['instructor_notes']
    
    # Optionally override the score
    if 'overall_score' in data:
        feedback.overall_score = float(data['overall_score'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'Feedback approved by instructor',
        'feedback': feedback.to_dict()
    }), 200


@feedback_bp.route('/feedback/publish', methods=['PUT'])
@jwt_required()
def publish_feedback():
    """
    Publish approved feedback to make it visible to students.
    Feedback must be approved before it can be published.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can publish feedback'}), 403
    
    data = request.get_json()
    feedback_id = data.get('feedback_id')
    
    if not feedback_id:
        return jsonify({'error': 'feedback_id is required'}), 400
    
    feedback = Feedback.query.get(feedback_id)
    if not feedback:
        return jsonify({'error': 'Feedback not found'}), 404
    
    if not feedback.approved:
        return jsonify({'error': 'Feedback must be approved before publishing'}), 400
    
    feedback.published = True
    
    # Update submission status to graded
    submission = Submission.query.get(feedback.submission_id)
    if submission:
        submission.status = 'graded'
    
    db.session.commit()
    
    return jsonify({
        'message': 'Feedback published and now visible to the student',
        'feedback': feedback.to_dict()
    }), 200
