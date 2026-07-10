"""
Unit tests for assignment endpoints.
Tests CRUD operations and role-based access control.
"""

import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from models import db
from config import TestConfig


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


def get_token(client, role='instructor'):
    """Helper to register a user and get a JWT token."""
    email = f'{role}_{id(client)}@test.com'
    client.post('/api/register', json={
        'name': f'Test {role.title()}',
        'email': email,
        'password': 'password123',
        'role': role
    })
    response = client.post('/api/login', json={
        'email': email, 'password': 'password123'
    })
    return response.get_json()['access_token']


class TestAssignments:
    """Tests for assignment CRUD endpoints."""

    def test_create_assignment_as_instructor(self, client):
        token = get_token(client, 'instructor')
        response = client.post('/api/assignments', 
            headers={'Authorization': f'Bearer {token}'},
            json={
                'title': 'Test Assignment',
                'description': 'A test assignment',
                'course': 'CS101',
                'due_date': '2026-12-31T23:59:00',
                'max_marks': 100
            })
        assert response.status_code == 201
        assert response.get_json()['assignment']['title'] == 'Test Assignment'

    def test_create_assignment_as_student_forbidden(self, client):
        token = get_token(client, 'student')
        response = client.post('/api/assignments',
            headers={'Authorization': f'Bearer {token}'},
            json={
                'title': 'Sneaky Assignment',
                'description': 'Should fail',
                'course': 'CS101',
                'due_date': '2026-12-31T23:59:00',
                'max_marks': 100
            })
        assert response.status_code == 403

    def test_get_assignments(self, client):
        token = get_token(client, 'instructor')
        headers = {'Authorization': f'Bearer {token}'}
        
        # Create an assignment first
        client.post('/api/assignments', headers=headers, json={
            'title': 'Listed Assignment',
            'description': 'Should appear in list',
            'course': 'CS201',
            'due_date': '2026-12-31T23:59:00',
            'max_marks': 80
        })
        
        response = client.get('/api/assignments', headers=headers)
        assert response.status_code == 200
        assignments = response.get_json()['assignments']
        assert len(assignments) >= 1

    def test_get_single_assignment(self, client):
        token = get_token(client, 'instructor')
        headers = {'Authorization': f'Bearer {token}'}
        
        create_resp = client.post('/api/assignments', headers=headers, json={
            'title': 'Single Assignment',
            'description': 'Get by ID',
            'course': 'CS301',
            'due_date': '2026-12-31T23:59:00',
            'max_marks': 100
        })
        aid = create_resp.get_json()['assignment']['id']
        
        response = client.get(f'/api/assignments/{aid}', headers=headers)
        assert response.status_code == 200
        assert response.get_json()['assignment']['title'] == 'Single Assignment'

    def test_update_assignment(self, client):
        token = get_token(client, 'instructor')
        headers = {'Authorization': f'Bearer {token}'}
        
        create_resp = client.post('/api/assignments', headers=headers, json={
            'title': 'Original Title',
            'description': 'Original',
            'course': 'CS101',
            'due_date': '2026-12-31T23:59:00',
            'max_marks': 100
        })
        aid = create_resp.get_json()['assignment']['id']
        
        response = client.put(f'/api/assignments/{aid}', headers=headers, json={
            'title': 'Updated Title'
        })
        assert response.status_code == 200
        assert response.get_json()['assignment']['title'] == 'Updated Title'

    def test_delete_assignment(self, client):
        token = get_token(client, 'instructor')
        headers = {'Authorization': f'Bearer {token}'}
        
        create_resp = client.post('/api/assignments', headers=headers, json={
            'title': 'To Delete',
            'description': 'Will be removed',
            'course': 'CS101',
            'due_date': '2026-12-31T23:59:00',
            'max_marks': 50
        })
        aid = create_resp.get_json()['assignment']['id']
        
        response = client.delete(f'/api/assignments/{aid}', headers=headers)
        assert response.status_code == 200

    def test_create_assignment_missing_fields(self, client):
        token = get_token(client, 'instructor')
        response = client.post('/api/assignments',
            headers={'Authorization': f'Bearer {token}'},
            json={'title': 'Incomplete'})
        assert response.status_code == 400
