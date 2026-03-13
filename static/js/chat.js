// Constants
const startDate = new Date('2023-08-19T00:00:00');

// DOM Elements
const timerEl = document.getElementById('relationship-timer');
const chatMessages = document.getElementById('chat-messages');
const msgInput = document.getElementById('msg-input');
const emojiBtn = document.getElementById('emoji-btn');
const emojiPicker = document.getElementById('emoji-picker');
const emojiGrid = document.getElementById('emoji-grid');
const imageUpload = document.getElementById('image-upload');
const imagePreviewContainer = document.getElementById('image-preview-container');
const imagePreview = document.getElementById('image-preview');
const datePicker = document.getElementById('date-picker');
const clearDateBtn = document.getElementById('clear-date-btn');

// Emojis array
const emojis = [
    '❤️', '🥰', '😍', '😘', '💕', '💞', '💓', '💗', 
    '💖', '💘', '💝', '🫶', '🥺', '😊', '😋', '🤗',
    '💫', '✨', '💐', '🌹', '🦋', '🎈', '💍', '💋'
];

let lastSeenMessageId = 0;
let isAtBottom = true;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initEmojiPicker();
    updateTimer();
    setInterval(updateTimer, 1000);
    
    fetchMessages();
    setInterval(fetchMessages, 2000); // Poll every 2 seconds
    
    // Track scrolling to determine if we should auto-scroll
    chatMessages.addEventListener('scroll', () => {
        const bottomOffset = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight;
        isAtBottom = bottomOffset < 50;
        
        if (isAtBottom) {
            markSeen();
        }
    });
    
    // Mark seen on click anywhere in window if at bottom
    window.addEventListener('click', (e) => {
        if (isAtBottom && !e.target.closest('.reaction-tooltip')) {
            markSeen();
        }
        
        // Hide reaction pickers if clicking outside
        if (!e.target.closest('.msg-row') && !e.target.closest('.reaction-tooltip')) {
            document.querySelectorAll('.reaction-tooltip').forEach(el => el.classList.add('d-none'));
        }
    });
    
    // Date Picker event listener
    datePicker.addEventListener('change', () => {
        if (datePicker.value) {
            clearDateBtn.classList.remove('d-none');
        } else {
            clearDateBtn.classList.add('d-none');
        }
        // Fetch immediately on date change
        fetchMessages(true);
    });
});

function clearDateFilter() {
    datePicker.value = '';
    clearDateBtn.classList.add('d-none');
    fetchMessages(true);
}

// Timer Logic
function updateTimer() {
    const now = new Date();
    const diff = now - startDate;
    
    const secondsObj = Math.floor(diff / 1000);
    const msPerDay = 24 * 60 * 60 * 1000;
    
    // Calculate approximate years and days
    const totalDays = Math.floor(diff / msPerDay);
    const years = Math.floor(totalDays / 365.25);
    const days = Math.floor(totalDays % 365.25);
    
    const hours = Math.floor((diff % msPerDay) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    const pad = (n) => n.toString().padStart(2, '0');
    
    timerEl.innerHTML = `
        ${years} Years ${days} Days ${pad(hours)} Hours ${pad(minutes)} Minutes ${pad(seconds)} Seconds
    `;
}

// Emoji Picker Logic
function initEmojiPicker() {
    emojis.forEach(emoji => {
        const span = document.createElement('span');
        span.className = 'emoji-item';
        span.innerText = emoji;
        span.onclick = () => {
            msgInput.value += emoji;
            msgInput.focus();
        };
        emojiGrid.appendChild(span);
    });
}

function toggleEmojiPicker() {
    emojiPicker.classList.toggle('d-none');
}

// Close emoji picker when clicking outside
document.addEventListener('click', (e) => {
    if (!emojiBtn.contains(e.target) && !emojiPicker.contains(e.target)) {
        emojiPicker.classList.add('d-none');
    }
});

// Chat Logic
async function fetchMessages(forceScroll=false) {
    try {
        let url = getMessagesUrl;
        if (datePicker.value) {
            url += `?date=${datePicker.value}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        renderMessages(data.messages, forceScroll);
    } catch (error) {
        console.error('Error fetching messages:', error);
    }
}


function renderMessages(messages) {
    let html = '';
    
    messages.forEach(msg => {
        const isSent = msg.sender === currentUsername;
        let ticks = '';
        
        if (isSent) {
            if (msg.is_seen) {
                ticks = '<span class="tick tick-blue"><i class="fa-solid fa-check-double"></i></span>';
            } else if (msg.is_delivered) {
                ticks = '<span class="tick"><i class="fa-solid fa-check-double"></i></span>';
            } else {
                ticks = '<span class="tick"><i class="fa-solid fa-check"></i></span>';
            }
        }
        
        
        // Group reactions by emoji
        let reactionHtml = '';
        if (msg.reactions && msg.reactions.length > 0) {
            const reactionCounts = {};
            msg.reactions.forEach(r => {
                reactionCounts[r.emoji] = (reactionCounts[r.emoji] || 0) + 1;
            });
            
            reactionHtml = '<div class="reaction-badge-container">';
            for (const [emoji, count] of Object.entries(reactionCounts)) {
                reactionHtml += `<span class="reaction-badge">${emoji}${count > 1 ? ' ' + count : ''}</span>`;
            }
            reactionHtml += '</div>';
        }
        
        // Build the message content (text or image)
        let contentHtml = '';
        if (msg.message_type === 'image' && msg.image_url) {
            contentHtml = `<img src="${msg.image_url}" class="msg-image img-fluid" onclick="openFullScreen('${msg.image_url}')">`;
            if (msg.text) {
                contentHtml += `<div class="mt-1">${msg.text}</div>`;
            }
        } else {
            contentHtml = `<div>${msg.text}</div>`;
        }

        const bubbleClass = isSent ? 'bubble-sent' : 'bubble-received';
        const rowClass = isSent ? 'msg-sent' : 'msg-received';
        
        html += `
            <div class="msg-row ${rowClass}" id="msg-${msg.id}">
                <div class="bubble ${bubbleClass} position-relative" oncontextmenu="showReactionMenu(event, ${msg.id})" onclick="handleBubbleClick(event, ${msg.id})">
                    ${contentHtml}
                    ${reactionHtml}
                    <div class="msg-meta">
                        ${msg.timestamp}
                        ${ticks}
                    </div>
                </div>
            </div>
        `;
        
        // Keep track of the highest ID to know when to scroll
        if (msg.id > lastSeenMessageId) {
            lastSeenMessageId = msg.id;
        }
    });
    
    // Only update DOM if necessary (can optimize this, but innerHTML is fine for this scale)
    if (chatMessages.innerHTML !== html) {
        chatMessages.innerHTML = html;
        if (isAtBottom || forceScroll) {
            scrollToBottom();
            if (isAtBottom) markSeen();
        }
    }
}

// Display image preview
function previewImage(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            imagePreview.src = e.target.result;
            imagePreviewContainer.classList.remove('d-none');
        }
        reader.readAsDataURL(file);
    }
}

function clearImagePreview() {
    imageUpload.value = '';
    imagePreviewContainer.classList.add('d-none');
    imagePreview.src = '';
}

async function sendMessage(e) {
    e.preventDefault();
    const text = msgInput.value.trim();
    const file = imageUpload.files[0];
    
    if (!text && !file) return;
    
    const formData = new FormData();
    if (text) formData.append('text', text);
    if (file) formData.append('image', file);
    
    // Optimistic clear
    msgInput.value = '';
    clearImagePreview();
    emojiPicker.classList.add('d-none');
    
    try {
        await fetch(sendMessageUrl, {
            method: 'POST',
            body: formData // Fetch API automatically sets correct multipart headers
        });
        
        fetchMessages(true); // Fetch immediately after sending and force scroll
    } catch(err) {
        console.error('Failed to send:', err);
    }
}

async function markSeen() {
    try {
        await fetch(markSeenUrl, {
            method: 'POST'
        });
    } catch(err) {
        // Silently fail
    }
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
    isAtBottom = true;
}

// Fullscreen Image Logic
function openFullScreen(imgUrl) {
    const modalImg = document.getElementById('full-screen-img');
    modalImg.src = imgUrl;
    const bsModal = new bootstrap.Modal(document.getElementById('imageModal'));
    bsModal.show();
}

// Reactions Logic
function handleBubbleClick(e, msgId) {
    // Only show on mobile click or if not caught by image click
    if (!e.target.classList.contains('msg-image')) {
        showReactionMenu(e, msgId);
    }
}

function showReactionMenu(e, msgId) {
    e.preventDefault(); // Prevent standard right-click context menu
    
    // Hide any existing menus
    document.querySelectorAll('.reaction-tooltip').forEach(el => el.classList.add('d-none'));
    
    // Create menu logic
    const bubble = e.currentTarget;
    const template = document.getElementById('reaction-picker-template');
    
    // Clone template or just move it
    template.dataset.msgId = msgId;
    bubble.appendChild(template);
    template.classList.remove('d-none');
}

async function sendReaction(e, emoji) {
    e.stopPropagation(); // prevent bubbling up to bubble click
    const menu = e.target.closest('.reaction-tooltip');
    const msgId = menu.dataset.msgId;
    
    menu.classList.add('d-none'); // hide menu immediately
    
    try {
        await fetch(sendReactionUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message_id: msgId, emoji: emoji })
        });
        fetchMessages(); // Refresh UI to show reaction
    } catch(err) {
        console.error("Failed to add reaction", err);
    }
}
