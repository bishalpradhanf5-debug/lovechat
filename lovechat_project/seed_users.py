import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'lovechat_project.settings')
django.setup()

from django.contrib.auth.models import User

def create_users():
    users_data = [
        {'username': 'Bishal', 'password': '111204'},
        {'username': 'Shristi', 'password': '240604'}
    ]

    for data in users_data:
        if not User.objects.filter(username=data['username']).exists():
            user = User.objects.create_user(username=data['username'], password=data['password'])
            print(f"User {user.username} created.")
        else:
            print(f"User {data['username']} already exists.")

if __name__ == '__main__':
    create_users()
