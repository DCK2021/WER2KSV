"""
Rubric routes — CRUD operations for assignment rubrics.
Instructors and admins can create/update rubrics.
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Rubric, Assignment, User

rubrics_bp = Blueprint('rubrics', __name__)


@rubrics_bp.route('/rubrics', methods=['GET'])
@jwt_required()
def get_rubrics():
    """Get all rubrics, optionally filtered by assignment_id."""
    assignment_id = request.args.get('assignment_id', type=int)
    
    query = Rubric.query
    if assignment_id:
        query = query.filter_by(assignment_id=assignment_id)
    
    rubrics = query.all()
    return jsonify({'rubrics': [r.to_dict() for r in rubrics]}), 200


@rubrics_bp.route('/rubrics/<int:rubric_id>', methods=['GET'])
@jwt_required()
def get_rubric(rubric_id):
    """Get a single rubric by ID."""
    rubric = Rubric.query.get(rubric_id)
    if not rubric:
        return jsonify({'error': 'Rubric not found'}), 404
    return jsonify({'rubric': rubric.to_dict()}), 200


@rubrics_bp.route('/rubrics', methods=['POST'])
@jwt_required()
def create_rubric():
    """Create a new rubric criterion (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can create rubrics'}), 403
    
    data = request.get_json()
    
    # Validate required fields
    required = ['assignment_id', 'criterion', 'weight']
    for field in required:
        if not data.get(field) and data.get(field) != 0:
            return jsonify({'error': f'{field} is required'}), 400
    
    # Verify assignment exists
    assignment = Assignment.query.get(data['assignment_id'])
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    # Validate weight
    try:
        weight = float(data['weight'])
        if weight <= 0:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({'error': 'Weight must be a positive number'}), 400
    
    rubric = Rubric(
        assignment_id=data['assignment_id'],
        criterion=data['criterion'],
        weight=weight,
        description=data.get('description', '')
    )
    
    db.session.add(rubric)
    db.session.commit()
    
    return jsonify({
        'message': 'Rubric created successfully',
        'rubric': rubric.to_dict()
    }), 201


@rubrics_bp.route('/rubrics/batch', methods=['POST'])
@jwt_required()
def create_rubrics_batch():
    """Create multiple rubric criteria at once (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can create rubrics'}), 403
    
    data = request.get_json()
    
    if not data.get('assignment_id') or not data.get('rubrics'):
        return jsonify({'error': 'assignment_id and rubrics array are required'}), 400
    
    assignment = Assignment.query.get(data['assignment_id'])
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    created_rubrics = []
    for item in data['rubrics']:
        if not item.get('criterion') or not item.get('weight'):
            continue
        
        rubric = Rubric(
            assignment_id=data['assignment_id'],
            criterion=item['criterion'],
            weight=float(item['weight']),
            description=item.get('description', '')
        )
        db.session.add(rubric)
        created_rubrics.append(rubric)
    
    db.session.commit()
    
    return jsonify({
        'message': f'{len(created_rubrics)} rubrics created',
        'rubrics': [r.to_dict() for r in created_rubrics]
    }), 201


@rubrics_bp.route('/rubrics/<int:rubric_id>', methods=['PUT'])
@jwt_required()
def update_rubric(rubric_id):
    """Update a rubric criterion (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can update rubrics'}), 403
    
    rubric = Rubric.query.get(rubric_id)
    if not rubric:
        return jsonify({'error': 'Rubric not found'}), 404
    
    data = request.get_json()
    
    if data.get('criterion'):
        rubric.criterion = data['criterion']
    if data.get('weight'):
        rubric.weight = float(data['weight'])
    if 'description' in data:
        rubric.description = data['description']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Rubric updated',
        'rubric': rubric.to_dict()
    }), 200


@rubrics_bp.route('/rubrics/<int:rubric_id>', methods=['DELETE'])
@jwt_required()
def delete_rubric(rubric_id):
    """Delete a rubric criterion (instructor/admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can delete rubrics'}), 403
    
    rubric = Rubric.query.get(rubric_id)
    if not rubric:
        return jsonify({'error': 'Rubric not found'}), 404
    
    db.session.delete(rubric)
    db.session.commit()
    
    return jsonify({'message': 'Rubric deleted'}), 200
