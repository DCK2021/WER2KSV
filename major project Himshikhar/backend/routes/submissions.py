"""
Submission routes — file upload, listing, and status management.
Students upload assignments; instructors view all submissions.
"""

import os
import uuid
from flask import Blueprint, request, jsonify, current_app, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from models import db, Submission, Assignment, User
from datetime import datetime

submissions_bp = Blueprint('submissions', __name__)


def allowed_file(filename):
    """Check if a file extension is allowed."""
    allowed = current_app.config.get('ALLOWED_EXTENSIONS', {'pdf', 'docx', 'txt', 'zip'})
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed


@submissions_bp.route('/submissions', methods=['GET'])
@jwt_required()
def get_submissions():
    """
    Get submissions.
    Students see only their own submissions.
    Instructors/admins see all or filter by assignment_id.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    assignment_id = request.args.get('assignment_id', type=int)
    student_id = request.args.get('student_id', type=int)
    
    query = Submission.query
    
    # Students can only see their own submissions
    if user.role == 'student':
        query = query.filter_by(student_id=user.id)
    else:
        # Instructors/admins can filter by student
        if student_id:
            query = query.filter_by(student_id=student_id)
    
    if assignment_id:
        query = query.filter_by(assignment_id=assignment_id)
    
    submissions = query.order_by(Submission.submission_date.desc()).all()
    return jsonify({'submissions': [s.to_dict() for s in submissions]}), 200


@submissions_bp.route('/submissions/<int:submission_id>', methods=['GET'])
@jwt_required()
def get_submission(submission_id):
    """Get a single submission by ID."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    submission = Submission.query.get(submission_id)
    if not submission:
        return jsonify({'error': 'Submission not found'}), 404
    
    # Students can only view their own submissions
    if user.role == 'student' and submission.student_id != user.id:
        return jsonify({'error': 'Access denied'}), 403
    
    return jsonify({'submission': submission.to_dict()}), 200


@submissions_bp.route('/submissions', methods=['POST'])
@jwt_required()
def create_submission():
    """
    Upload a new submission.
    Validates file type, size, and prevents duplicate submissions.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Get assignment_id from form data
    assignment_id = request.form.get('assignment_id', type=int)
    if not assignment_id:
        return jsonify({'error': 'assignment_id is required'}), 400
    
    # Verify assignment exists
    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    # Check for duplicate submission
    existing = Submission.query.filter_by(
        assignment_id=assignment_id,
        student_id=user.id
    ).first()
    
    if existing:
        return jsonify({'error': 'You have already submitted this assignment. Please contact your instructor to resubmit.'}), 409
    
    # Check file presence
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    # Validate file type
    if not allowed_file(file.filename):
        return jsonify({'error': 'File type not allowed. Accepted: PDF, DOCX, TXT, ZIP'}), 400
    
    # Secure the filename and add UUID to prevent collisions
    original_filename = secure_filename(file.filename)
    unique_filename = f"{uuid.uuid4().hex}_{original_filename}"
    
    # Ensure upload directory exists
    upload_dir = current_app.config['UPLOAD_FOLDER']
    os.makedirs(upload_dir, exist_ok=True)
    
    filepath = os.path.join(upload_dir, unique_filename)
    file.save(filepath)
    
    # Create submission record
    submission = Submission(
        assignment_id=assignment_id,
        student_id=user.id,
        filename=original_filename,
        filepath=filepath,
        status='submitted',
        submission_date=datetime.utcnow()
    )
    
    db.session.add(submission)
    db.session.commit()
    
    return jsonify({
        'message': 'Submission uploaded successfully',
        'submission': submission.to_dict()
    }), 201


@submissions_bp.route('/submissions/<int:submission_id>/download', methods=['GET'])
@jwt_required()
def download_submission(submission_id):
    """Download a submitted file."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    submission = Submission.query.get(submission_id)
    if not submission:
        return jsonify({'error': 'Submission not found'}), 404
    
    # Students can only download their own files
    if user.role == 'student' and submission.student_id != user.id:
        return jsonify({'error': 'Access denied'}), 403
    
    if not os.path.exists(submission.filepath):
        return jsonify({'error': 'File not found on server'}), 404
    
    return send_file(
        submission.filepath,
        as_attachment=True,
        download_name=submission.filename
    )


@submissions_bp.route('/submissions/<int:submission_id>/status', methods=['PUT'])
@jwt_required()
def update_submission_status(submission_id):
    """Update submission status (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can update submission status'}), 403
    
    submission = Submission.query.get(submission_id)
    if not submission:
        return jsonify({'error': 'Submission not found'}), 404
    
    data = request.get_json()
    status = data.get('status')
    
    if status not in ['submitted', 'reviewed', 'graded']:
        return jsonify({'error': 'Invalid status. Must be: submitted, reviewed, graded'}), 400
    
    submission.status = status
    db.session.commit()
    
    return jsonify({
        'message': 'Status updated',
        'submission': submission.to_dict()
    }), 200
