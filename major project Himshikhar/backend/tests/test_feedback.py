"""
Unit tests for feedback endpoints.
Tests AI feedback generation, approval workflow, and publishing.
"""

import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from models import db, User, Assignment, Submission, Feedback
from config import TestConfig
from datetime import datetime


@pytest.fixture
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def setup_data(app):
    """Create test users, assignment, and submission."""
    with app.app_context():
        # Create users
        instructor = User(name='Instructor', email='inst@test.com', role='instructor')
        instructor.set_password('password123')
        student = User(name='Student', email='stud@test.com', role='student')
        student.set_password('password123')
        
        db.session.add_all([instructor, student])
        db.session.commit()
        
        # Create assignment
        assignment = Assignment(
            title='Test Assignment',
            description='Test description',
            course='CS101',
            due_date=datetime(2026, 12, 31),
            max_marks=100
        )
        db.session.add(assignment)
        db.session.commit()
        
        # Create a test file
        upload_dir = app.config['UPLOAD_FOLDER']
        os.makedirs(upload_dir, exist_ok=True)
        test_file = os.path.join(upload_dir, 'test_submission.txt')
        with open(test_file, 'w') as f:
            f.write("This is a test submission with code.\ndef hello():\n    print('Hello World')\n")
        
        # Create submission
        submission = Submission(
            assignment_id=assignment.id,
            student_id=student.id,
            filename='test_submission.txt',
            filepath=test_file,
            status='submitted'
        )
        db.session.add(submission)
        db.session.commit()
        
        return {
            'instructor_id': instructor.id,
            'student_id': student.id,
            'assignment_id': assignment.id,
            'submission_id': submission.id
        }


def login(client, email):
    """Helper to login and get token."""
    resp = client.post('/api/login', json={'email': email, 'password': 'password123'})
    return resp.get_json()['access_token']


class TestFeedbackGeneration:
    """Tests for AI feedback generation."""

    def test_generate_feedback(self, client, setup_data):
        token = login(client, 'inst@test.com')
        response = client.post('/api/feedback/generate',
            headers={'Authorization': f'Bearer {token}'},
            json={'submission_id': setup_data['submission_id']})
        assert response.status_code == 201
        data = response.get_json()
        assert data['feedback']['approved'] is False
        assert data['feedback']['published'] is False
        assert 'overall_score' in data['feedback']

    def test_generate_feedback_student_forbidden(self, client, setup_data):
        token = login(client, 'stud@test.com')
        response = client.post('/api/feedback/generate',
            headers={'Authorization': f'Bearer {token}'},
            json={'submission_id': setup_data['submission_id']})
        assert response.status_code == 403

    def test_generate_duplicate_feedback(self, client, setup_data):
        token = login(client, 'inst@test.com')
        client.post('/api/feedback/generate',
            headers={'Authorization': f'Bearer {token}'},
            json={'submission_id': setup_data['submission_id']})
        response = client.post('/api/feedback/generate',
            headers={'Authorization': f'Bearer {token}'},
            json={'submission_id': setup_data['submission_id']})
        assert response.status_code == 409


class TestFeedbackApproval:
    """Tests for feedback approval and publishing workflow."""

    def _create_feedback(self, client, setup_data):
        token = login(client, 'inst@test.com')
        headers = {'Authorization': f'Bearer {token}'}
        resp = client.post('/api/feedback/generate', headers=headers,
            json={'submission_id': setup_data['submission_id']})
        return resp.get_json()['feedback']['id'], token, headers

    def test_approve_feedback(self, client, setup_data):
        fb_id, token, headers = self._create_feedback(client, setup_data)
        response = client.put('/api/feedback/approve', headers=headers,
            json={'feedback_id': fb_id})
        assert response.status_code == 200
        assert response.get_json()['feedback']['approved'] is True

    def test_publish_without_approval_fails(self, client, setup_data):
        fb_id, token, headers = self._create_feedback(client, setup_data)
        response = client.put('/api/feedback/publish', headers=headers,
            json={'feedback_id': fb_id})
        assert response.status_code == 400

    def test_publish_after_approval(self, client, setup_data):
        fb_id, token, headers = self._create_feedback(client, setup_data)
        client.put('/api/feedback/approve', headers=headers,
            json={'feedback_id': fb_id})
        response = client.put('/api/feedback/publish', headers=headers,
            json={'feedback_id': fb_id})
        assert response.status_code == 200
        assert response.get_json()['feedback']['published'] is True

    def test_student_cannot_see_unpublished(self, client, setup_data):
        fb_id, _, headers = self._create_feedback(client, setup_data)
        student_token = login(client, 'stud@test.com')
        response = client.get(f'/api/feedback/{fb_id}',
            headers={'Authorization': f'Bearer {student_token}'})
        assert response.status_code == 403

    def test_student_can_see_published(self, client, setup_data):
        fb_id, _, headers = self._create_feedback(client, setup_data)
        client.put('/api/feedback/approve', headers=headers,
            json={'feedback_id': fb_id})
        client.put('/api/feedback/publish', headers=headers,
            json={'feedback_id': fb_id})
        
        student_token = login(client, 'stud@test.com')
        response = client.get(f'/api/feedback/{fb_id}',
            headers={'Authorization': f'Bearer {student_token}'})
        assert response.status_code == 200


class TestFeedbackEditing:
    """Tests for editing AI-generated feedback."""

    def test_edit_feedback(self, client, setup_data):
        token = login(client, 'inst@test.com')
        headers = {'Authorization': f'Bearer {token}'}
        resp = client.post('/api/feedback/generate', headers=headers,
            json={'submission_id': setup_data['submission_id']})
        fb_id = resp.get_json()['feedback']['id']
        
        response = client.put(f'/api/feedback/{fb_id}', headers=headers,
            json={
                'strengths': 'Updated strengths',
                'instructor_notes': 'Good work overall'
            })
        assert response.status_code == 200
        assert response.get_json()['feedback']['strengths'] == 'Updated strengths'
