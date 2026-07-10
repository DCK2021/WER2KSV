"""
Database seed script — populates the database with realistic sample data from CSV files.
Creates default users (students, instructors, admin) and loads assignments, rubrics,
submissions, and feedback from the database/ CSV files.
"""

import os
import sys
import csv
from datetime import datetime

# Ensure imports work from backend directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from models import db, User, Course, Assignment, Rubric, Submission, Feedback


def get_csv_path(filename):
    """Get the absolute path to a CSV file in the database/ directory."""
    return os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        'database',
        filename
    )


def seed_users():
    """Create default users for all three roles."""
    users = [
        # Students
        {'name': 'Aarav Sharma', 'email': 'aarav@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Priya Patel', 'email': 'priya@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Rahul Gupta', 'email': 'rahul@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Sneha Verma', 'email': 'sneha@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Vikram Singh', 'email': 'vikram@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Ananya Reddy', 'email': 'ananya@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Karan Joshi', 'email': 'karan@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Meera Nair', 'email': 'meera@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Arjun Kumar', 'email': 'arjun@student.edu', 'password': 'student123', 'role': 'student'},
        {'name': 'Divya Mishra', 'email': 'divya@student.edu', 'password': 'student123', 'role': 'student'},
        # Instructors
        {'name': 'Dr. Rajesh Iyer', 'email': 'rajesh@instructor.edu', 'password': 'instructor123', 'role': 'instructor'},
        {'name': 'Prof. Sunita Das', 'email': 'sunita@instructor.edu', 'password': 'instructor123', 'role': 'instructor'},
        # Admin
        {'name': 'Admin User', 'email': 'admin@platform.edu', 'password': 'admin123', 'role': 'admin'},
    ]
    
    created = 0
    for u in users:
        if not User.query.filter_by(email=u['email']).first():
            user = User(name=u['name'], email=u['email'], role=u['role'])
            user.set_password(u['password'])
            db.session.add(user)
            created += 1
    
    db.session.commit()
    print(f"  ✓ Created {created} users ({len(users)} total defined)")
    return created


def seed_courses():
    """Create sample courses."""
    courses = [
        {'name': 'Data Structures & Algorithms', 'code': 'CS201', 'description': 'Fundamental data structures and algorithm design'},
        {'name': 'Database Systems', 'code': 'CS301', 'description': 'Relational databases, SQL, and schema design'},
        {'name': 'Web Development', 'code': 'CS401', 'description': 'Full-stack web development with modern frameworks'},
        {'name': 'Machine Learning', 'code': 'CS450', 'description': 'Introduction to machine learning algorithms and applications'},
        {'name': 'Cybersecurity', 'code': 'CS410', 'description': 'Network security, cryptography, and ethical hacking'},
        {'name': 'Operating Systems', 'code': 'CS310', 'description': 'OS concepts, process management, and scheduling'},
        {'name': 'Software Engineering', 'code': 'CS350', 'description': 'Software design principles and engineering practices'},
        {'name': 'Cloud Computing', 'code': 'CS420', 'description': 'Cloud architectures, services, and deployment'},
    ]
    
    created = 0
    for c in courses:
        if not Course.query.filter_by(code=c['code']).first():
            course = Course(**c)
            db.session.add(course)
            created += 1
    
    db.session.commit()
    print(f"  ✓ Created {created} courses")
    return created


def seed_assignments():
    """Load assignments from CSV file."""
    csv_path = get_csv_path('assignments.csv')
    if not os.path.exists(csv_path):
        print(f"  ✗ assignments.csv not found at {csv_path}")
        return 0
    
    created = 0
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if not Assignment.query.get(int(row['id'])):
                # Find course_id from course code
                course_code = row['course'].split(' ')[0] if ' ' in row['course'] else row['course']
                course = Course.query.filter_by(code=course_code).first()
                
                assignment = Assignment(
                    id=int(row['id']),
                    title=row['title'],
                    description=row['description'],
                    course=row['course'],
                    course_id=course.id if course else None,
                    due_date=datetime.fromisoformat(row['due_date']),
                    max_marks=int(row['max_marks'])
                )
                db.session.add(assignment)
                created += 1
    
    db.session.commit()
    print(f"  ✓ Created {created} assignments")
    return created


def seed_rubrics():
    """Load rubrics from CSV file."""
    csv_path = get_csv_path('rubric.csv')
    if not os.path.exists(csv_path):
        print(f"  ✗ rubric.csv not found at {csv_path}")
        return 0
    
    created = 0
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if not Rubric.query.get(int(row['id'])):
                rubric = Rubric(
                    id=int(row['id']),
                    assignment_id=int(row['assignment_id']),
                    criterion=row['criterion'],
                    weight=float(row['weight']),
                    description=row['description']
                )
                db.session.add(rubric)
                created += 1
    
    db.session.commit()
    print(f"  ✓ Created {created} rubrics")
    return created


def seed_submissions():
    """Load submissions from CSV and create placeholder files."""
    csv_path = get_csv_path('submissions.csv')
    if not os.path.exists(csv_path):
        print(f"  ✗ submissions.csv not found at {csv_path}")
        return 0
    
    upload_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
    os.makedirs(upload_dir, exist_ok=True)
    
    created = 0
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if not Submission.query.get(int(row['id'])):
                # Create a sample text file for each submission
                sample_filename = row['filepath'].replace('uploads/', '')
                filepath = os.path.join(upload_dir, sample_filename)
                
                if not os.path.exists(filepath):
                    student = User.query.get(int(row['student_id']))
                    assignment = Assignment.query.get(int(row['assignment_id']))
                    student_name = student.name if student else f"Student {row['student_id']}"
                    assignment_title = assignment.title if assignment else f"Assignment {row['assignment_id']}"
                    
                    with open(filepath, 'w', encoding='utf-8') as sf:
                        sf.write(f"# {assignment_title}\n")
                        sf.write(f"# Submitted by: {student_name}\n")
                        sf.write(f"# Date: {row['submission_date']}\n\n")
                        sf.write(generate_sample_content(int(row['assignment_id']), student_name))
                
                submission = Submission(
                    id=int(row['id']),
                    assignment_id=int(row['assignment_id']),
                    student_id=int(row['student_id']),
                    filename=row['filename'],
                    filepath=filepath,
                    status=row['status'],
                    submission_date=datetime.fromisoformat(row['submission_date'])
                )
                db.session.add(submission)
                created += 1
    
    db.session.commit()
    print(f"  ✓ Created {created} submissions with sample files")
    return created


def seed_feedback():
    """Load feedback from CSV file."""
    csv_path = get_csv_path('feedback_logs.csv')
    if not os.path.exists(csv_path):
        print(f"  ✗ feedback_logs.csv not found at {csv_path}")
        return 0
    
    created = 0
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            if not Feedback.query.get(int(row['id'])):
                feedback = Feedback(
                    id=int(row['id']),
                    submission_id=int(row['submission_id']),
                    overall_score=float(row['overall_score']),
                    strengths=row['strengths'],
                    improvements=row['improvements'],
                    missing_criteria=row['missing_criteria'],
                    confidence=float(row['confidence']),
                    approved=row['approved'].strip().lower() == 'true',
                    published=row['published'].strip().lower() == 'true'
                )
                db.session.add(feedback)
                created += 1
    
    db.session.commit()
    print(f"  ✓ Created {created} feedback records")
    return created


def generate_sample_content(assignment_id, student_name):
    """Generate realistic sample submission content based on assignment type."""
    contents = {
        1: f"""
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    def __init__(self):
        self.head = None
    
    def insert(self, data):
        new_node = Node(data)
        new_node.next = self.head
        self.head = new_node
    
    def delete(self, key):
        temp = self.head
        if temp and temp.data == key:
            self.head = temp.next
            return
        while temp and temp.next:
            if temp.next.data == key:
                temp.next = temp.next.next
                return
            temp = temp.next
    
    def display(self):
        current = self.head
        while current:
            print(current.data, end=' -> ')
            current = current.next
        print('None')

class BSTNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None

class BST:
    def __init__(self):
        self.root = None
    
    def insert(self, key):
        self.root = self._insert(self.root, key)
    
    def _insert(self, node, key):
        if not node:
            return BSTNode(key)
        if key < node.key:
            node.left = self._insert(node.left, key)
        elif key > node.key:
            node.right = self._insert(node.right, key)
        return node
    
    def inorder(self):
        result = []
        self._inorder(self.root, result)
        return result
    
    def _inorder(self, node, result):
        if node:
            self._inorder(node.left, result)
            result.append(node.key)
            self._inorder(node.right, result)

# Testing
ll = LinkedList()
for i in [5, 3, 8, 1, 4]:
    ll.insert(i)
ll.display()

bst = BST()
for val in [50, 30, 70, 20, 40, 60, 80]:
    bst.insert(val)
print("BST Inorder:", bst.inorder())
""",
        2: f"""
-- E-Commerce Database Schema
-- Author: {student_name}

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    category_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE products (
    product_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    category_id INTEGER REFERENCES categories(category_id)
);

CREATE TABLE orders (
    order_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'pending'
);

CREATE TABLE order_items (
    item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(order_id),
    product_id INTEGER NOT NULL REFERENCES products(product_id),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL
);
""",
        3: """
import React, { useState } from 'react';

// Button Component
export const Button = ({ children, variant = 'primary', onClick, disabled }) => {
    return (
        <button className={`btn btn-${variant}`} onClick={onClick} disabled={disabled}>
            {children}
        </button>
    );
};

// Modal Component
export const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button onClick={onClose}>&times;</button>
                </div>
                <div className="modal-body">{children}</div>
            </div>
        </div>
    );
};

// Input Component
export const Input = ({ label, type = 'text', value, onChange, error }) => {
    return (
        <div className="form-group">
            {label && <label>{label}</label>}
            <input type={type} value={value} onChange={onChange} className={error ? 'error' : ''} />
            {error && <span className="error-text">{error}</span>}
        </div>
    );
};
""",
        4: """
import numpy as np
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression as SklearnLR

class LogisticRegression:
    def __init__(self, learning_rate=0.01, n_iterations=1000):
        self.lr = learning_rate
        self.n_iter = n_iterations
        self.weights = None
        self.bias = None
    
    def sigmoid(self, z):
        return 1 / (1 + np.exp(-np.clip(z, -500, 500)))
    
    def fit(self, X, y):
        n_samples, n_features = X.shape
        self.weights = np.zeros(n_features)
        self.bias = 0
        
        for _ in range(self.n_iter):
            linear_model = np.dot(X, self.weights) + self.bias
            y_pred = self.sigmoid(linear_model)
            
            dw = (1 / n_samples) * np.dot(X.T, (y_pred - y))
            db = (1 / n_samples) * np.sum(y_pred - y)
            
            self.weights -= self.lr * dw
            self.bias -= self.lr * db
    
    def predict(self, X):
        linear_model = np.dot(X, self.weights) + self.bias
        y_pred = self.sigmoid(linear_model)
        return (y_pred >= 0.5).astype(int)
    
    def accuracy(self, y_true, y_pred):
        return np.mean(y_true == y_pred)

# Load data (binary classification: setosa vs non-setosa)
iris = load_iris()
X = iris.data[:100]
y = iris.target[:100]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

# Custom implementation
model = LogisticRegression(learning_rate=0.1, n_iterations=1000)
model.fit(X_train, y_train)
custom_pred = model.predict(X_test)
print(f"Custom LR Accuracy: {model.accuracy(y_test, custom_pred):.4f}")

# Sklearn comparison
sklearn_model = SklearnLR()
sklearn_model.fit(X_train, y_train)
sklearn_pred = sklearn_model.predict(X_test)
print(f"Sklearn LR Accuracy: {np.mean(y_test == sklearn_pred):.4f}")
""",
    }
    
    # Default content for assignments not in the map
    default = f"""
# Assignment Submission
# Author: {student_name}

This is a sample submission demonstrating understanding of the core concepts.
The implementation covers the key requirements outlined in the assignment description.

## Approach
1. Analyzed the problem requirements
2. Designed the solution architecture  
3. Implemented core functionality
4. Tested with sample data
5. Documented the approach

## Key Findings
- The solution handles the primary use cases effectively
- Edge cases have been considered where applicable
- Performance is within acceptable bounds

## Conclusion
This submission addresses the main objectives of the assignment.
Further improvements could include additional optimization and testing.
"""
    
    return contents.get(assignment_id, default)


def seed_all():
    """Run all seed functions in order."""
    print("\n" + "=" * 50)
    print("  Seeding Database")
    print("=" * 50)
    
    seed_users()
    seed_courses()
    seed_assignments()
    seed_rubrics()
    seed_submissions()
    seed_feedback()
    
    print("\n" + "=" * 50)
    print("  Seeding Complete!")
    print("=" * 50)
    print("\n  Default login credentials:")
    print("  Student:    aarav@student.edu / student123")
    print("  Instructor: rajesh@instructor.edu / instructor123")
    print("  Admin:      admin@platform.edu / admin123\n")


if __name__ == '__main__':
    app = create_app()
    with app.app_context():
        seed_all()
