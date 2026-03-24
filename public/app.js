(() => {
  // ========== EMOJI & STICKER DATA ==========
  const EMOJI_CATEGORIES = {
    '😊': ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','😊','😇','🥰','😍','🤩','😘','😗','😚','😙','🥲','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🫢','🫣','🤫','🤔','🫡','🤐','🤨','😐','😑','😶','🫥','😏','😒','🙄','😬','😮‍💨','🤥','😌','😔','😪','🤤','😴','😷'],
    '❤️': ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💕','💞','💓','💗','💖','💘','💝','💔','❣️','💋','🫶','🤝','👍','👎','👊','✊','🤛','🤜','🤞','✌️','🫰','🤟','🤘','👌','🤌','🤏','👈','👉','👆','👇','☝️','✋','🤚','🖐','🖖','👋','🤙','💪','🫵'],
    '🎉': ['🎉','🎊','🎈','🎂','🎁','🎀','🎗','🏆','🥇','🥈','🥉','⚽','🏀','🏈','⚾','🎾','🏐','🏉','🎱','🏓','🏸','🥊','🎮','🕹','🎲','♟','🎯','🎳','🎻','🎹','🎺','🥁','🎷','🪗','🎸','🎤','🎧','🎼','🎵','🎶','🎬','🎭'],
    '🍕': ['🍕','🍔','🍟','🌭','🍿','🧂','🥓','🥚','🍳','🧇','🥞','🧈','🍞','🥐','🥨','🧀','🥗','🥙','🥪','🌮','🌯','🫔','🥘','🍲','🫕','🥣','🥫','🍝','🍜','🍛','🍣','🍱','🥟','🦪','🍙','🍚','🍘','🍥','🥠','🥮','🍡','🍧','🍨','🍦','🥧','🧁','🍰','🎂','🍮'],
    '🌸': ['🌸','🌺','🌹','🥀','🌷','🌻','🌼','💐','🪷','🍀','☘️','🌿','🪻','🌱','🌲','🌳','🌴','🪵','🌵','🍁','🍂','🍃','🪺','🐣','🐥','🦋','🐛','🐝','🪲','🐞','🦗','🪳','🕷','🐌','🐚','🦎','🐍','🐢','🐠','🐟','🐬','🐳','🐋','🦈','🪸'],
    '☀️': ['☀️','🌤','⛅','🌥','☁️','🌦','🌧','⛈','🌩','🌪','🌫','🌬','🌈','☔','⚡','❄️','☃️','⛄','🌊','💧','💦','🔥','✨','⭐','🌟','💫','🌙','🌛','🌜','🌝','🌞','☀️','🪐','💥','🌍','🌎','🌏']
  };

  const STICKERS = [
    '🎉','🥳','🎊','🪅','💃','🕺','🙌','👏','🤝','💪',
    '🔥','💯','⭐','✨','🌈','🦄','🐱','🐶','🐼','🦊',
    '🌺','🌸','💐','🌹','🍕','🍦','☕','🧋','🍩','🎂',
    '💖','💕','💗','💝','🫶','😂','🤣','😭','🥺','😤',
    '💀','👻','🤖','👽','🎃','🦋','🐝','🌻','🍀','🌙',
    '🎵','🎶','🎸','🎤','🎮','🏆','🥇','🎯','🚀','⚡'
  ];

  // ========== STATE ==========
  let currentUser = null;
  let partnerName = null;
  let socket = null;
  let typingTimeout = null;
  let pendingPhotoData = null;

  // ========== DOM ELEMENTS ==========
  const $ = (sel) => document.querySelector(sel);
  const loginScreen = $('#login-screen');
  const chatScreen = $('#chat-screen');
  const loginForm = $('#login-form');
  const loginError = $('#login-error');
  const userIdInput = $('#userId');
  const passwordInput = $('#password');
  const chatMessages = $('#chat-messages');
  const welcomeMsg = $('#welcome-msg');
  const messageInput = $('#message-input');
  const btnSend = $('#btn-send');
  const btnEmoji = $('#btn-emoji');
  const btnSticker = $('#btn-sticker');
  const emojiPanel = $('#emoji-panel');
  const emojiTabs = $('#emoji-tabs');
  const emojiGrid = $('#emoji-grid');
  const stickerPanel = $('#sticker-panel');
  const stickerGrid = $('#sticker-grid');
  const stickerClose = $('#sticker-close');
  const partnerAvatar = $('#partner-avatar');
  const partnerNameEl = $('#partner-name');
  const partnerStatus = $('#partner-status');
  const typingIndicator = $('#typing-indicator');
  const typingName = typingIndicator.querySelector('.typing-name');
  const btnEndTimeline = $('#btn-end-timeline');
  const photoInput = $('#photo-input');
  const photoPreviewOverlay = $('#photo-preview-overlay');
  const photoPreviewImg = $('#photo-preview-img');
  const btnCancelPhoto = $('#btn-cancel-photo');
  const btnSendPhoto = $('#btn-send-photo');
  const fullimageOverlay = $('#fullimage-overlay');
  const fullimageImg = $('#fullimage-img');
  const fullimageClose = $('#fullimage-close');

  // ========== INIT SOCKET ==========
  function initSocket() {
    socket = io({ transports: ['websocket', 'polling'] });

    socket.on('new-message', (msg) => {
      appendMessage(msg);
      scrollToBottom();
    });

    socket.on('user-status', ({ name, status }) => {
      if (name !== currentUser) {
        updatePartnerStatus(status);
      }
    });

    socket.on('online-users', (users) => {
      const isPartnerOnline = users.includes(partnerName);
      updatePartnerStatus(isPartnerOnline ? 'online' : 'offline');
    });

    socket.on('user-typing', ({ name, isTyping }) => {
      if (name !== currentUser) {
        typingName.textContent = name;
        typingIndicator.classList.toggle('active', isTyping);
        if (isTyping) scrollToBottom();
      }
    });

    socket.on('timeline-ended', ({ by }) => {
      // Clear all messages
      chatMessages.innerHTML = '';
      const notice = document.createElement('div');
      notice.className = 'timeline-notice';
      notice.textContent = `Timeline ended by ${by}. All messages cleared.`;
      chatMessages.appendChild(notice);
      welcomeMsg.remove();
    });

    socket.on('force-disconnect', (reason) => {
      alert('Disconnected: ' + reason);
      location.reload();
    });

    socket.on('disconnect', () => {
      updatePartnerStatus('offline');
    });
  }

  // ========== LOGIN ==========
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginError.textContent = '';

    const userId = userIdInput.value.trim();
    const password = passwordInput.value.trim();

    if (!userId || !password) {
      loginError.textContent = 'Please fill in all fields';
      return;
    }

    if (!socket) initSocket();

    socket.emit('login', { userId, password }, (response) => {
      if (!response.success) {
        loginError.textContent = response.error;
        return;
      }

      currentUser = response.name;
      partnerName = currentUser === 'Sachin' ? 'Manisha' : 'Sachin';

      // Set up header
      partnerAvatar.textContent = partnerName[0];
      partnerAvatar.classList.add(partnerName.toLowerCase());
      partnerNameEl.textContent = partnerName;

      // Switch screens
      loginScreen.classList.remove('active');
      chatScreen.classList.add('active');

      // Load existing messages
      if (response.messages && response.messages.length > 0) {
        welcomeMsg.style.display = 'none';
        response.messages.forEach(msg => appendMessage(msg));
        scrollToBottom();
      }

      messageInput.focus();
    });
  });

  // ========== MESSAGING ==========
  function sendTextMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    socket.emit('chat-message', { text, type: 'text' });
    messageInput.value = '';
    messageInput.style.height = 'auto';
    socket.emit('typing', false);
  }

  btnSend.addEventListener('click', sendTextMessage);

  messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendTextMessage();
    }
  });

  // Auto-resize textarea
  messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 100) + 'px';

    // Typing indicator
    socket.emit('typing', true);
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => socket.emit('typing', false), 2000);
  });

  // ========== RENDER MESSAGE ==========
  function appendMessage(msg) {
    if (welcomeMsg) welcomeMsg.style.display = 'none';

    const wrapper = document.createElement('div');
    wrapper.className = `message-wrapper ${msg.sender === currentUser ? 'sent' : 'received'}`;

    const bubble = document.createElement('div');
    const senderClass = msg.sender.toLowerCase();
    
    if (msg.type === 'sticker') {
      bubble.className = `message-bubble sticker-msg ${senderClass}`;
      bubble.textContent = msg.text;
    } else if (msg.type === 'photo') {
      bubble.className = `message-bubble photo-msg ${senderClass}`;
      const img = document.createElement('img');
      img.src = msg.text;
      img.alt = 'Shared photo';
      img.addEventListener('click', () => showFullImage(msg.text));
      bubble.appendChild(img);
    } else {
      bubble.className = `message-bubble ${senderClass}`;
      bubble.textContent = msg.text;
    }

    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = msg.timestamp;

    wrapper.appendChild(bubble);
    wrapper.appendChild(time);
    chatMessages.appendChild(wrapper);
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });
  }

  // ========== EMOJI PANEL ==========
  function buildEmojiPanel() {
    const categories = Object.keys(EMOJI_CATEGORIES);
    
    // Build tabs
    emojiTabs.innerHTML = '';
    categories.forEach((cat, i) => {
      const tab = document.createElement('button');
      tab.className = `emoji-tab${i === 0 ? ' active' : ''}`;
      tab.textContent = cat;
      tab.addEventListener('click', () => {
        emojiTabs.querySelectorAll('.emoji-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        renderEmojiGrid(cat);
      });
      emojiTabs.appendChild(tab);
    });

    renderEmojiGrid(categories[0]);
  }

  function renderEmojiGrid(category) {
    emojiGrid.innerHTML = '';
    EMOJI_CATEGORIES[category].forEach(emoji => {
      const item = document.createElement('span');
      item.className = 'emoji-item';
      item.textContent = emoji;
      item.addEventListener('click', () => {
        messageInput.value += emoji;
        messageInput.focus();
      });
      emojiGrid.appendChild(item);
    });
  }

  btnEmoji.addEventListener('click', (e) => {
    e.stopPropagation();
    stickerPanel.classList.remove('active');
    emojiPanel.classList.toggle('active');
  });

  // ========== STICKER PANEL ==========
  function buildStickerPanel() {
    stickerGrid.innerHTML = '';
    STICKERS.forEach(sticker => {
      const item = document.createElement('span');
      item.className = 'sticker-item';
      item.textContent = sticker;
      item.addEventListener('click', () => {
        socket.emit('chat-message', { text: sticker, type: 'sticker' });
        stickerPanel.classList.remove('active');
      });
      stickerGrid.appendChild(item);
    });
  }

  btnSticker.addEventListener('click', (e) => {
    e.stopPropagation();
    emojiPanel.classList.remove('active');
    stickerPanel.classList.toggle('active');
  });

  stickerClose.addEventListener('click', () => {
    stickerPanel.classList.remove('active');
  });

  // Close panels on outside click
  document.addEventListener('click', (e) => {
    if (!emojiPanel.contains(e.target) && e.target !== btnEmoji) {
      emojiPanel.classList.remove('active');
    }
    if (!stickerPanel.contains(e.target) && e.target !== btnSticker) {
      stickerPanel.classList.remove('active');
    }
  });

  // ========== PHOTO SHARING ==========
  photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Photo must be under 5MB');
      photoInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      pendingPhotoData = ev.target.result;
      photoPreviewImg.src = pendingPhotoData;
      photoPreviewOverlay.classList.add('active');
    };
    reader.readAsDataURL(file);
    photoInput.value = '';
  });

  btnCancelPhoto.addEventListener('click', () => {
    pendingPhotoData = null;
    photoPreviewOverlay.classList.remove('active');
  });

  btnSendPhoto.addEventListener('click', () => {
    if (pendingPhotoData) {
      socket.emit('chat-message', { text: pendingPhotoData, type: 'photo' });
      pendingPhotoData = null;
      photoPreviewOverlay.classList.remove('active');
    }
  });

  // Full image view
  function showFullImage(src) {
    fullimageImg.src = src;
    fullimageOverlay.classList.add('active');
  }

  fullimageClose.addEventListener('click', () => {
    fullimageOverlay.classList.remove('active');
  });

  fullimageOverlay.addEventListener('click', (e) => {
    if (e.target === fullimageOverlay) {
      fullimageOverlay.classList.remove('active');
    }
  });

  // ========== END TIMELINE ==========
  btnEndTimeline.addEventListener('click', () => {
    showConfirm('End Timeline?', 'This will permanently erase all messages for both users.', () => {
      socket.emit('end-timeline');
    });
  });

  function showConfirm(title, message, onConfirm) {
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';
    overlay.innerHTML = `
      <div class="confirm-dialog">
        <h3>${title}</h3>
        <p>${message}</p>
        <div class="confirm-actions">
          <button class="confirm-cancel">Cancel</button>
          <button class="confirm-yes">Yes, Clear</button>
        </div>
      </div>
    `;

    overlay.querySelector('.confirm-cancel').addEventListener('click', () => overlay.remove());
    overlay.querySelector('.confirm-yes').addEventListener('click', () => {
      onConfirm();
      overlay.remove();
    });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    document.body.appendChild(overlay);
  }

  // ========== PARTNER STATUS ==========
  function updatePartnerStatus(status) {
    partnerStatus.textContent = status;
    partnerStatus.classList.toggle('online', status === 'online');
  }

  // ========== INIT ==========
  buildEmojiPanel();
  buildStickerPanel();
  userIdInput.focus();
})();
