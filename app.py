from flask import Flask, render_template, request, redirect, url_for, jsonify
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os

app = Flask(__name__)

# Database configuration - uses SQLite
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'todos.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)


class Todo(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    created_date = db.Column(db.DateTime, default=datetime.utcnow)
    task = db.Column(db.String(500), nullable=False)
    comment = db.Column(db.String(500), default='')
    priority = db.Column(db.Integer, default=0)
    completed = db.Column(db.Boolean, default=False)

    def to_dict(self):
        return {
            'id': self.id,
            'created_date': self.created_date.strftime('%Y-%m-%d %H:%M'),
            'task': self.task,
            'comment': self.comment,
            'priority': self.priority,
            'completed': self.completed
        }


# Create tables
with app.app_context():
    db.create_all()


@app.route('/')
def index():
    sort_by = request.args.get('sort', 'created_date')
    sort_order = request.args.get('order', 'desc')
    filter_comment = request.args.get('filter', '')

    query = Todo.query

    # Filter by comment
    if filter_comment:
        query = query.filter(Todo.comment.ilike(f'%{filter_comment}%'))

    # Sort
    if sort_by == 'priority':
        if sort_order == 'asc':
            query = query.order_by(Todo.priority.asc())
        else:
            query = query.order_by(Todo.priority.desc())
    elif sort_by == 'comment':
        if sort_order == 'asc':
            query = query.order_by(Todo.comment.asc())
        else:
            query = query.order_by(Todo.comment.desc())
    else:  # created_date
        if sort_order == 'asc':
            query = query.order_by(Todo.created_date.asc())
        else:
            query = query.order_by(Todo.created_date.desc())

    todos = query.all()
    return render_template('index.html', todos=todos, sort_by=sort_by,
                           sort_order=sort_order, filter_comment=filter_comment)


@app.route('/add', methods=['POST'])
def add():
    task = request.form.get('task', '').strip()
    comment = request.form.get('comment', '').strip()
    priority = request.form.get('priority', 0, type=int)

    if task:
        todo = Todo(task=task, comment=comment, priority=priority)
        db.session.add(todo)
        db.session.commit()

    return redirect(url_for('index'))


@app.route('/delete/<int:id>', methods=['POST'])
def delete(id):
    todo = Todo.query.get_or_404(id)
    db.session.delete(todo)
    db.session.commit()
    return jsonify({'success': True})


@app.route('/update/<int:id>', methods=['POST'])
def update(id):
    todo = Todo.query.get_or_404(id)
    data = request.get_json()

    if 'task' in data:
        todo.task = data['task'].strip()
    if 'comment' in data:
        todo.comment = data['comment'].strip()
    if 'priority' in data:
        todo.priority = int(data['priority'])

    db.session.commit()
    return jsonify({'success': True, 'todo': todo.to_dict()})


@app.route('/get/<int:id>')
def get_todo(id):
    todo = Todo.query.get_or_404(id)
    return jsonify(todo.to_dict())


@app.route('/toggle/<int:id>', methods=['POST'])
def toggle_completed(id):
    todo = Todo.query.get_or_404(id)
    todo.completed = not todo.completed
    db.session.commit()
    return jsonify({'success': True, 'completed': todo.completed})


if __name__ == '__main__':
    app.run(debug=True)
