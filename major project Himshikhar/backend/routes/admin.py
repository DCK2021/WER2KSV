"""
Admin routes — user management, course management, and system logs.
Only accessible by administrators.
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, User, Course, Assignment, Submission, Feedback

admin_bp = Blueprint('admin', __name__)


@admin_bp.route('/admin/users', methods=['GET'])
@jwt_required()
def get_users():
    """Get all users (admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    role_filter = request.args.get('role')
    query = User.query
    if role_filter:
        query = query.filter_by(role=role_filter)
    
    users = query.order_by(User.created_at.desc()).all()
    return jsonify({'users': [u.to_dict() for u in users]}), 200


@admin_bp.route('/admin/users/<int:target_id>', methods=['PUT'])
@jwt_required()
def update_user(target_id):
    """Update a user's details or role (admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    target = User.query.get(target_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    
    if data.get('name'):
        target.name = data['name']
    if data.get('email'):
        existing = User.query.filter_by(email=data['email']).first()
        if existing and existing.id != target.id:
            return jsonify({'error': 'Email already in use'}), 409
        target.email = data['email']
    if data.get('role'):
        if data['role'] not in ['student', 'instructor', 'admin']:
            return jsonify({'error': 'Invalid role'}), 400
        target.role = data['role']
    if data.get('password'):
        target.set_password(data['password'])
    
    db.session.commit()
    
    return jsonify({
        'message': 'User updated',
        'user': target.to_dict()
    }), 200


@admin_bp.route('/admin/users/<int:target_id>', methods=['DELETE'])
@jwt_required()
def delete_user(target_id):
    """Delete a user (admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    if target_id == user.id:
        return jsonify({'error': 'Cannot delete your own account'}), 400
    
    target = User.query.get(target_id)
    if not target:
        return jsonify({'error': 'User not found'}), 404
    
    db.session.delete(target)
    db.session.commit()
    
    return jsonify({'message': 'User deleted'}), 200


# ---- Course Management ----

@admin_bp.route('/courses', methods=['GET'])
@jwt_required()
def get_courses():
    """Get all courses."""
    courses = Course.query.order_by(Course.name).all()
    return jsonify({'courses': [c.to_dict() for c in courses]}), 200


@admin_bp.route('/courses', methods=['POST'])
@jwt_required()
def create_course():
    """Create a new course (admin/instructor only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can create courses'}), 403
    
    data = request.get_json()
    
    if not data.get('name') or not data.get('code'):
        return jsonify({'error': 'Course name and code are required'}), 400
    
    if Course.query.filter_by(code=data['code']).first():
        return jsonify({'error': 'Course code already exists'}), 409
    
    course = Course(
        name=data['name'],
        code=data['code'],
        description=data.get('description', '')
    )
    
    db.session.add(course)
    db.session.commit()
    
    return jsonify({
        'message': 'Course created',
        'course': course.to_dict()
    }), 201


@admin_bp.route('/courses/<int:course_id>', methods=['PUT'])
@jwt_required()
def update_course(course_id):
    """Update a course (admin/instructor only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can update courses'}), 403
    
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    data = request.get_json()
    
    if data.get('name'):
        course.name = data['name']
    if data.get('code'):
        existing = Course.query.filter_by(code=data['code']).first()
        if existing and existing.id != course.id:
            return jsonify({'error': 'Course code already exists'}), 409
        course.code = data['code']
    if 'description' in data:
        course.description = data['description']
    
    db.session.commit()
    
    return jsonify({
        'message': 'Course updated',
        'course': course.to_dict()
    }), 200


@admin_bp.route('/courses/<int:course_id>', methods=['DELETE'])
@jwt_required()
def delete_course(course_id):
    """Delete a course (admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    course = Course.query.get(course_id)
    if not course:
        return jsonify({'error': 'Course not found'}), 404
    
    db.session.delete(course)
    db.session.commit()
    
    return jsonify({'message': 'Course deleted'}), 200


# ---- System Logs ----

@admin_bp.route('/admin/logs', methods=['GET'])
@jwt_required()
def get_logs():
    """Get system activity logs (admin only)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    # Build activity log from database records
    logs = []
    
    # Recent submissions
    recent_submissions = Submission.query.order_by(
        Submission.submission_date.desc()
    ).limit(20).all()
    
    for sub in recent_submissions:
        logs.append({
            'type': 'submission',
            'message': f'{sub.student.name} submitted "{sub.filename}" for {sub.assignment.title}',
            'timestamp': sub.submission_date.isoformat() if sub.submission_date else None,
            'user': sub.student.name if sub.student else 'Unknown'
        })
    
    # Recent feedback
    recent_feedback = Feedback.query.order_by(
        Feedback.created_at.desc()
    ).limit(20).all()
    
    for fb in recent_feedback:
        submission = Submission.query.get(fb.submission_id)
        status = 'published' if fb.published else ('approved' if fb.approved else 'pending')
        logs.append({
            'type': 'feedback',
            'message': f'Feedback ({status}) for submission #{fb.submission_id}',
            'timestamp': fb.created_at.isoformat() if fb.created_at else None,
            'user': submission.student.name if submission and submission.student else 'Unknown'
        })
    
    # Sort all logs by timestamp descending
    logs.sort(key=lambda x: x.get('timestamp', ''), reverse=True)
    
    return jsonify({'logs': logs[:50]}), 200


@admin_bp.route('/admin/stats', methods=['GET'])
@jwt_required()
def get_admin_stats():
    """Get admin dashboard statistics."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    return jsonify({
        'stats': {
            'total_users': User.query.count(),
            'total_students': User.query.filter_by(role='student').count(),
            'total_instructors': User.query.filter_by(role='instructor').count(),
            'total_admins': User.query.filter_by(role='admin').count(),
            'total_courses': Course.query.count(),
            'total_assignments': Assignment.query.count(),
            'total_submissions': Submission.query.count(),
            'total_feedback': Feedback.query.count()
        }
    }), 200
