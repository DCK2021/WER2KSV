"""
Assignment routes — CRUD operations for assignments.
Instructors and admins can create/update, all authenticated users can view.
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Assignment, User, Rubric
from datetime import datetime

assignments_bp = Blueprint('assignments', __name__)


@assignments_bp.route('/assignments', methods=['GET'])
@jwt_required()
def get_assignments():
    """Get all assignments, optionally filtered by course."""
    course = request.args.get('course')
    
    query = Assignment.query
    if course:
        query = query.filter_by(course=course)
    
    assignments = query.order_by(Assignment.due_date.desc()).all()
    return jsonify({'assignments': [a.to_dict() for a in assignments]}), 200


@assignments_bp.route('/assignments/<int:assignment_id>', methods=['GET'])
@jwt_required()
def get_assignment(assignment_id):
    """Get a single assignment by ID with its rubrics."""
    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    result = assignment.to_dict()
    result['rubrics'] = [r.to_dict() for r in assignment.rubrics]
    return jsonify({'assignment': result}), 200


@assignments_bp.route('/assignments', methods=['POST'])
@jwt_required()
def create_assignment():
    """Create a new assignment (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can create assignments'}), 403
    
    data = request.get_json()
    
    # Validate required fields
    required = ['title', 'description', 'course', 'due_date', 'max_marks']
    for field in required:
        if not data.get(field):
            return jsonify({'error': f'{field} is required'}), 400
    
    # Parse due date
    try:
        due_date = datetime.fromisoformat(data['due_date'].replace('Z', '+00:00'))
    except (ValueError, AttributeError):
        return jsonify({'error': 'Invalid due_date format. Use ISO format (YYYY-MM-DDTHH:MM:SS)'}), 400
    
    # Validate max_marks
    try:
        max_marks = int(data['max_marks'])
        if max_marks <= 0:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({'error': 'max_marks must be a positive integer'}), 400
    
    assignment = Assignment(
        title=data['title'],
        description=data['description'],
        course=data['course'],
        course_id=data.get('course_id'),
        due_date=due_date,
        max_marks=max_marks
    )
    
    db.session.add(assignment)
    db.session.commit()
    
    return jsonify({
        'message': 'Assignment created successfully',
        'assignment': assignment.to_dict()
    }), 201


@assignments_bp.route('/assignments/<int:assignment_id>', methods=['PUT'])
@jwt_required()
def update_assignment(assignment_id):
    """Update an existing assignment (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can update assignments'}), 403
    
    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    data = request.get_json()
    
    if data.get('title'):
        assignment.title = data['title']
    if data.get('description'):
        assignment.description = data['description']
    if data.get('course'):
        assignment.course = data['course']
    if data.get('due_date'):
        try:
            assignment.due_date = datetime.fromisoformat(data['due_date'].replace('Z', '+00:00'))
        except (ValueError, AttributeError):
            return jsonify({'error': 'Invalid due_date format'}), 400
    if data.get('max_marks'):
        assignment.max_marks = int(data['max_marks'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'Assignment updated',
        'assignment': assignment.to_dict()
    }), 200


@assignments_bp.route('/assignments/<int:assignment_id>', methods=['DELETE'])
@jwt_required()
def delete_assignment(assignment_id):
    """Delete an assignment (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can delete assignments'}), 403
    
    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    db.session.delete(assignment)
    db.session.commit()
    
    return jsonify({'message': 'Assignment deleted'}), 200
