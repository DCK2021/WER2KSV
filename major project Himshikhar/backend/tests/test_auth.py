"""
Unit tests for authentication endpoints.
Tests registration, login, profile access, and error handling.
"""

import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app import create_app
from models import db, User
from config import TestConfig


@pytest.fixture
def app():
    """Create application for testing."""
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create test client."""
    return app.test_client()


@pytest.fixture
def auth_headers(client):
    """Register a user and return auth headers."""
    client.post('/api/register', json={
        'name': 'Test User',
        'email': 'test@example.com',
        'password': 'password123',
        'role': 'student'
    })
    response = client.post('/api/login', json={
        'email': 'test@example.com',
        'password': 'password123'
    })
    token = response.get_json()['access_token']
    return {'Authorization': f'Bearer {token}'}


class TestRegistration:
    """Tests for the POST /api/register endpoint."""

    def test_register_success(self, client):
        response = client.post('/api/register', json={
            'name': 'John Doe',
            'email': 'john@example.com',
            'password': 'password123',
            'role': 'student'
        })
        assert response.status_code == 201
        data = response.get_json()
        assert data['user']['name'] == 'John Doe'
        assert data['user']['email'] == 'john@example.com'
        assert 'access_token' in data

    def test_register_missing_fields(self, client):
        response = client.post('/api/register', json={
            'name': 'John Doe'
        })
        assert response.status_code == 400

    def test_register_duplicate_email(self, client):
        client.post('/api/register', json={
            'name': 'John', 'email': 'dup@example.com',
            'password': 'pass123', 'role': 'student'
        })
        response = client.post('/api/register', json={
            'name': 'Jane', 'email': 'dup@example.com',
            'password': 'pass456', 'role': 'student'
        })
        assert response.status_code == 409

    def test_register_invalid_role(self, client):
        response = client.post('/api/register', json={
            'name': 'John', 'email': 'john2@example.com',
            'password': 'pass123', 'role': 'superuser'
        })
        assert response.status_code == 400

    def test_register_short_password(self, client):
        response = client.post('/api/register', json={
            'name': 'John', 'email': 'john3@example.com',
            'password': '123', 'role': 'student'
        })
        assert response.status_code == 400


class TestLogin:
    """Tests for the POST /api/login endpoint."""

    def test_login_success(self, client):
        client.post('/api/register', json={
            'name': 'Login User', 'email': 'login@example.com',
            'password': 'password123', 'role': 'student'
        })
        response = client.post('/api/login', json={
            'email': 'login@example.com',
            'password': 'password123'
        })
        assert response.status_code == 200
        assert 'access_token' in response.get_json()

    def test_login_wrong_password(self, client):
        client.post('/api/register', json={
            'name': 'User', 'email': 'wp@example.com',
            'password': 'correct', 'role': 'student'
        })
        response = client.post('/api/login', json={
            'email': 'wp@example.com',
            'password': 'wrong'
        })
        assert response.status_code == 401

    def test_login_nonexistent_user(self, client):
        response = client.post('/api/login', json={
            'email': 'ghost@example.com',
            'password': 'password'
        })
        assert response.status_code == 401

    def test_login_missing_fields(self, client):
        response = client.post('/api/login', json={})
        assert response.status_code == 400


class TestProfile:
    """Tests for the GET/PUT /api/profile endpoints."""

    def test_get_profile(self, client, auth_headers):
        response = client.get('/api/profile', headers=auth_headers)
        assert response.status_code == 200
        assert response.get_json()['user']['email'] == 'test@example.com'

    def test_get_profile_no_token(self, client):
        response = client.get('/api/profile')
        assert response.status_code == 401

    def test_update_profile(self, client, auth_headers):
        response = client.put('/api/profile', headers=auth_headers, json={
            'name': 'Updated Name'
        })
        assert response.status_code == 200
        assert response.get_json()['user']['name'] == 'Updated Name'
