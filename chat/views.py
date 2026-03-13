from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login as auth_login, logout
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json
from .models import Message
from django.contrib.auth.models import User
from django.db.models import Q

def login_view(request):
    if request.user.is_authenticated:
        return redirect('chat_room')

    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        
        if username not in ['Bishal', 'Shristi']:
            return render(request, 'login.html', {'error': 'Unauthorized access'})
            
        user = authenticate(request, username=username, password=password)
        if user is not None:
            auth_login(request, user)
            return redirect('chat_room')
        else:
            return render(request, 'login.html', {'error': 'Invalid credentials'})
            
    return render(request, 'login.html')

@login_required
def chat_room(request):
    other_username = 'Shristi' if request.user.username == 'Bishal' else 'Bishal'
    partner = User.objects.get(username=other_username)
    return render(request, 'chat.html', {'partner': partner})

@login_required
def get_messages(request):
    other_username = 'Shristi' if request.user.username == 'Bishal' else 'Bishal'
    partner = User.objects.get(username=other_username)
    
    # Check for date filter
    filter_date = request.GET.get('date')
    
    # Mark messages from partner as delivered if not seen yet
    Message.objects.filter(sender=partner, receiver=request.user, is_delivered=False).update(is_delivered=True)
    
    messages = Message.objects.filter(
        Q(sender=request.user, receiver=partner) | Q(sender=partner, receiver=request.user)
    )
    
    if filter_date:
        messages = messages.filter(timestamp__date=filter_date)
        
    messages = messages.order_by('timestamp')
    
    msg_list = []
    for m in messages:
        reactions = [{'user': r.user.username, 'emoji': r.emoji} for r in m.reactions.all()]
        msg_list.append({
            'id': m.id,
            'sender': m.sender.username,
            'text': m.message_text,
            'image_url': m.image.url if m.image else None,
            'message_type': m.message_type,
            'timestamp': m.timestamp.strftime('%I:%M %p'),
            'is_delivered': m.is_delivered,
            'is_seen': m.is_seen,
            'reactions': reactions
        })
        
    return JsonResponse({'messages': msg_list})

@login_required
@csrf_exempt
def send_message(request):
    if request.method == 'POST':
        other_username = 'Shristi' if request.user.username == 'Bishal' else 'Bishal'
        partner = User.objects.get(username=other_username)
        
        # Determine if it's JSON (text only) or FormData (image)
        content_type = request.content_type
        
        if 'application/json' in content_type:
            data = json.loads(request.body)
            text = data.get('text')
            
            if text:
                msg = Message.objects.create(
                    sender=request.user,
                    receiver=partner,
                    message_text=text,
                    message_type='text'
                )
                return JsonResponse({'status': 'success', 'id': msg.id})
        else:
            text = request.POST.get('text', '')
            image = request.FILES.get('image')
            
            if image:
                msg = Message.objects.create(
                    sender=request.user,
                    receiver=partner,
                    message_text=text,
                    image=image,
                    message_type='image'
                )
                return JsonResponse({'status': 'success', 'id': msg.id})
                
    return JsonResponse({'status': 'error'})

@login_required
@csrf_exempt
def mark_seen(request):
    if request.method == 'POST':
        other_username = 'Shristi' if request.user.username == 'Bishal' else 'Bishal'
        partner = User.objects.get(username=other_username)
        
        # Mark all messages from partner as seen
        Message.objects.filter(sender=partner, receiver=request.user, is_seen=False).update(is_seen=True, is_delivered=True)
        return JsonResponse({'status': 'success'})
    return JsonResponse({'status': 'error'})

@login_required
@csrf_exempt
def react_message(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        message_id = data.get('message_id')
        emoji = data.get('emoji')
        
        if message_id and emoji:
            try:
                from .models import MessageReaction
                msg = Message.objects.get(id=message_id)
                
                # Check if reaction exists and toggle/update
                reaction, created = MessageReaction.objects.get_or_create(
                    message=msg,
                    user=request.user,
                    defaults={'emoji': emoji}
                )
                
                if not created:
                    if reaction.emoji == emoji:
                        reaction.delete() # Toggle off if clicking same emoji
                    else:
                        reaction.emoji = emoji # Update if clicking different emoji
                        reaction.save()
                        
                return JsonResponse({'status': 'success'})
            except Message.DoesNotExist:
                return JsonResponse({'status': 'error', 'msg': 'Message not found'})
                
    return JsonResponse({'status': 'error'})

def custom_logout(request):
    logout(request)
    return redirect('login')
