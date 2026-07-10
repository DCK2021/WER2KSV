"""
Database initialization script.
Creates all tables and optionally seeds with sample data.
"""

import os
import sys

# Add backend to path
backend_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backend')
sys.path.insert(0, backend_dir)

from app import create_app
from models import db


def init_database(seed=False):
    """Initialize the database — create tables and optionally seed data."""
    app = create_app()
    
    with app.app_context():
        print("Creating database tables...")
        db.create_all()
        print("✓ All tables created successfully.")
        
        # Verify tables
        from sqlalchemy import inspect
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        print(f"\nTables in database: {', '.join(tables)}")
        
        if seed:
            print("\nSeeding database with sample data...")
            from seed import seed_all
            seed_all()
    
    print("\n✓ Database initialization complete.")


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description='Initialize the database')
    parser.add_argument('--seed', action='store_true', help='Seed the database with sample data')
    args = parser.parse_args()
    
    init_database(seed=args.seed)
