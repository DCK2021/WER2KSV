"""
Analytics routes — aggregated data for instructor dashboards.
Provides stats on submissions, scores, common mistakes, and approval rates.
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, Feedback, Submission, Assignment, Rubric, User
from sqlalchemy import func

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/analytics', methods=['GET'])
@jwt_required()
def get_analytics():
    """
    Get comprehensive analytics data.
    Accessible by instructors and admins.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can view analytics'}), 403
    
    # Total submissions count
    total_submissions = Submission.query.count()
    
    # Submission status breakdown
    submitted_count = Submission.query.filter_by(status='submitted').count()
    reviewed_count = Submission.query.filter_by(status='reviewed').count()
    graded_count = Submission.query.filter_by(status='graded').count()
    
    # Feedback statistics
    total_feedback = Feedback.query.count()
    approved_count = Feedback.query.filter_by(approved=True).count()
    published_count = Feedback.query.filter_by(published=True).count()
    pending_count = Feedback.query.filter_by(approved=False).count()
    
    # Average score
    avg_score_result = db.session.query(func.avg(Feedback.overall_score)).filter(
        Feedback.overall_score.isnot(None)
    ).scalar()
    avg_score = round(float(avg_score_result), 1) if avg_score_result else 0
    
    # Average confidence
    avg_confidence_result = db.session.query(func.avg(Feedback.confidence)).filter(
        Feedback.confidence.isnot(None)
    ).scalar()
    avg_confidence = round(float(avg_confidence_result), 2) if avg_confidence_result else 0
    
    # Score distribution (for histogram)
    score_ranges = {
        '0-20': 0, '21-40': 0, '41-60': 0, '61-80': 0, '81-100': 0
    }
    all_feedback = Feedback.query.filter(Feedback.overall_score.isnot(None)).all()
    for fb in all_feedback:
        score = fb.overall_score
        if score <= 20:
            score_ranges['0-20'] += 1
        elif score <= 40:
            score_ranges['21-40'] += 1
        elif score <= 60:
            score_ranges['41-60'] += 1
        elif score <= 80:
            score_ranges['61-80'] += 1
        else:
            score_ranges['81-100'] += 1
    
    # Per-assignment breakdown
    assignments = Assignment.query.all()
    assignment_stats = []
    for assignment in assignments:
        sub_count = Submission.query.filter_by(assignment_id=assignment.id).count()
        feedback_items = db.session.query(Feedback).join(
            Submission, Feedback.submission_id == Submission.id
        ).filter(Submission.assignment_id == assignment.id).all()
        
        scores = [f.overall_score for f in feedback_items if f.overall_score is not None]
        avg = round(sum(scores) / len(scores), 1) if scores else 0
        
        assignment_stats.append({
            'assignment_id': assignment.id,
            'title': assignment.title,
            'course': assignment.course,
            'submission_count': sub_count,
            'feedback_count': len(feedback_items),
            'average_score': avg,
            'max_marks': assignment.max_marks
        })
    
    # Common improvement areas (extract from feedback text)
    common_issues = extract_common_issues(all_feedback)
    
    # Instructor approval rate
    approval_rate = round((approved_count / total_feedback * 100), 1) if total_feedback > 0 else 0
    
    # Submissions over time (last 30 entries grouped by date)
    submissions_timeline = db.session.query(
        func.date(Submission.submission_date).label('date'),
        func.count(Submission.id).label('count')
    ).group_by(func.date(Submission.submission_date)).order_by(
        func.date(Submission.submission_date)
    ).limit(30).all()
    
    timeline_data = [{'date': str(s.date), 'count': s.count} for s in submissions_timeline]
    
    # User stats
    total_students = User.query.filter_by(role='student').count()
    total_instructors = User.query.filter_by(role='instructor').count()
    
    return jsonify({
        'analytics': {
            'overview': {
                'total_submissions': total_submissions,
                'total_feedback': total_feedback,
                'average_score': avg_score,
                'average_confidence': avg_confidence,
                'approval_rate': approval_rate,
                'total_students': total_students,
                'total_instructors': total_instructors
            },
            'submission_status': {
                'submitted': submitted_count,
                'reviewed': reviewed_count,
                'graded': graded_count
            },
            'feedback_status': {
                'approved': approved_count,
                'published': published_count,
                'pending': pending_count
            },
            'score_distribution': score_ranges,
            'assignment_stats': assignment_stats,
            'common_issues': common_issues,
            'submissions_timeline': timeline_data
        }
    }), 200


def extract_common_issues(feedback_list):
    """
    Extract common improvement themes from feedback text.
    Simple keyword frequency analysis.
    """
    issue_keywords = {
        'Error Handling': ['error handling', 'exception', 'try-catch', 'error management'],
        'Code Documentation': ['documentation', 'comments', 'docstring', 'documented'],
        'Testing': ['testing', 'test cases', 'unit test', 'validation'],
        'Code Structure': ['structure', 'organization', 'modular', 'architecture'],
        'Edge Cases': ['edge case', 'boundary', 'corner case', 'edge condition'],
        'Performance': ['performance', 'optimization', 'efficient', 'complexity'],
        'Citations': ['citation', 'reference', 'source', 'bibliography'],
        'Analysis Depth': ['depth', 'deeper analysis', 'thorough', 'comprehensive'],
        'Formatting': ['formatting', 'format', 'presentation', 'layout'],
        'Requirements Coverage': ['requirement', 'criteria', 'rubric', 'missing']
    }
    
    issue_counts = {k: 0 for k in issue_keywords}
    
    for fb in feedback_list:
        text = (fb.improvements or '').lower() + ' ' + (fb.missing_criteria or '').lower()
        for issue, keywords in issue_keywords.items():
            if any(kw in text for kw in keywords):
                issue_counts[issue] += 1
    
    # Sort by frequency and return top issues
    sorted_issues = sorted(issue_counts.items(), key=lambda x: x[1], reverse=True)
    return [{'issue': k, 'count': v} for k, v in sorted_issues if v > 0][:8]


@analytics_bp.route('/analytics/assignment/<int:assignment_id>', methods=['GET'])
@jwt_required()
def get_assignment_analytics(assignment_id):
    """Get detailed analytics for a specific assignment."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user or user.role not in ['instructor', 'admin']:
        return jsonify({'error': 'Only instructors and admins can view analytics'}), 403
    
    assignment = Assignment.query.get(assignment_id)
    if not assignment:
        return jsonify({'error': 'Assignment not found'}), 404
    
    submissions = Submission.query.filter_by(assignment_id=assignment_id).all()
    
    scores = []
    for sub in submissions:
        if sub.feedback and sub.feedback.overall_score is not None:
            scores.append({
                'student_name': sub.student.name,
                'score': sub.feedback.overall_score,
                'confidence': sub.feedback.confidence,
                'approved': sub.feedback.approved,
                'published': sub.feedback.published
            })
    
    avg_score = round(sum(s['score'] for s in scores) / len(scores), 1) if scores else 0
    
    # Rubric performance
    rubrics = Rubric.query.filter_by(assignment_id=assignment_id).all()
    rubric_data = [{'criterion': r.criterion, 'weight': r.weight} for r in rubrics]
    
    return jsonify({
        'assignment': assignment.to_dict(),
        'total_submissions': len(submissions),
        'graded_count': len(scores),
        'average_score': avg_score,
        'max_marks': assignment.max_marks,
        'scores': scores,
        'rubrics': rubric_data
    }), 200
