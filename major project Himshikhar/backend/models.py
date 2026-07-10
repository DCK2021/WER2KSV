"""
SQLAlchemy database models for the AI Assignment Feedback Platform.
Defines all tables, relationships, and serialization methods.
"""

from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()


class User(db.Model):
    """User model supporting student, instructor, and admin roles."""
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='student')  # student, instructor, admin
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    submissions = db.relationship('Submission', backref='student', lazy=True)

    def set_password(self, password):
        """Hash and store the user's password."""
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        """Verify a password against the stored hash."""
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        """Serialize user to dictionary (excludes password hash)."""
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Course(db.Model):
    """Course model for organizing assignments."""
    __tablename__ = 'courses'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    code = db.Column(db.String(20), unique=True, nullable=False)
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    assignments = db.relationship('Assignment', backref='course_ref', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'description': self.description,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Assignment(db.Model):
    """Assignment model with rubric and submission relationships."""
    __tablename__ = 'assignments'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    course = db.Column(db.String(100), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id'), nullable=True)
    due_date = db.Column(db.DateTime, nullable=False)
    max_marks = db.Column(db.Integer, nullable=False, default=100)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    rubrics = db.relationship('Rubric', backref='assignment', lazy=True, cascade='all, delete-orphan')
    submissions = db.relationship('Submission', backref='assignment', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'course': self.course,
            'course_id': self.course_id,
            'due_date': self.due_date.isoformat() if self.due_date else None,
            'max_marks': self.max_marks,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'rubric_count': len(self.rubrics),
            'submission_count': len(self.submissions)
        }


class Rubric(db.Model):
    """Rubric criterion linked to an assignment."""
    __tablename__ = 'rubrics'

    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey('assignments.id'), nullable=False)
    criterion = db.Column(db.String(200), nullable=False)
    weight = db.Column(db.Float, nullable=False)
    description = db.Column(db.Text)

    def to_dict(self):
        return {
            'id': self.id,
            'assignment_id': self.assignment_id,
            'criterion': self.criterion,
            'weight': self.weight,
            'description': self.description
        }


class Submission(db.Model):
    """Student submission for an assignment."""
    __tablename__ = 'submissions'

    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey('assignments.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    filepath = db.Column(db.String(500), nullable=False)
    status = db.Column(db.String(20), default='submitted')  # submitted, reviewed, graded
    submission_date = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    feedback = db.relationship('Feedback', backref='submission', lazy=True, uselist=False)

    def to_dict(self):
        return {
            'id': self.id,
            'assignment_id': self.assignment_id,
            'student_id': self.student_id,
            'student_name': self.student.name if self.student else None,
            'student_email': self.student.email if self.student else None,
            'assignment_title': self.assignment.title if self.assignment else None,
            'course': self.assignment.course if self.assignment else None,
            'filename': self.filename,
            'filepath': self.filepath,
            'status': self.status,
            'submission_date': self.submission_date.isoformat() if self.submission_date else None,
            'has_feedback': self.feedback is not None,
            'feedback': self.feedback.to_dict() if self.feedback else None
        }


class Feedback(db.Model):
    """AI-generated feedback for a submission, requiring instructor approval."""
    __tablename__ = 'feedback'

    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey('submissions.id'), nullable=False, unique=True)
    overall_score = db.Column(db.Float)  # Suggested score (NOT a final grade)
    strengths = db.Column(db.Text)
    improvements = db.Column(db.Text)
    missing_criteria = db.Column(db.Text)
    confidence = db.Column(db.Float)  # AI confidence score 0-1
    approved = db.Column(db.Boolean, default=False)
    published = db.Column(db.Boolean, default=False)
    instructor_notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'submission_id': self.submission_id,
            'overall_score': self.overall_score,
            'strengths': self.strengths,
            'improvements': self.improvements,
            'missing_criteria': self.missing_criteria,
            'confidence': self.confidence,
            'approved': self.approved,
            'published': self.published,
            'instructor_notes': self.instructor_notes,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
