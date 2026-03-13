from django.urls import path
from . import views

urlpatterns = [
    path('', views.login_view, name='login'),
    path('chat/', views.chat_room, name='chat_room'),
    path('chat/get_messages/', views.get_messages, name='get_messages'),
    path('chat/send_message/', views.send_message, name='send_message'),
    path('chat/mark_seen/', views.mark_seen, name='mark_seen'),
    path('chat/react/', views.react_message, name='react_message'),
    path('logout/', views.custom_logout, name='logout'),
]
