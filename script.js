/* ============ ConnectHub Advanced - Client-side Social Media App ============
   Plain HTML/CSS/JS. All data lives in the browser's localStorage, so it
   persists between visits on the same browser. No backend/server required.
   Open two different browsers (or one normal + one incognito window) to
   simulate two separate users interacting with each other.
   ============================================================================ */

const DB_KEYS = {
  USERS: 'ch2_users',
  POSTS: 'ch2_posts',
  FOLLOWS: 'ch2_follows',
  NOTIFICATIONS: 'ch2_notifications',
  CURRENT_USER: 'ch2_current_user',
  THEME: 'ch2_theme'
};

let currentView = 'feed';
let viewedProfileUserId = null; // which user's profile is currently shown
let newPostImageData = null;
let registerAvatarData = null;
let editAvatarData = null;

// ---------- Storage helpers ----------
const store = {
  get(key, fallback) {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

function getUsers() { return store.get(DB_KEYS.USERS, []); }
function saveUsers(v) { store.set(DB_KEYS.USERS, v); }
function getPosts() { return store.get(DB_KEYS.POSTS, []); }
function savePosts(v) { store.set(DB_KEYS.POSTS, v); }
function getFollows() { return store.get(DB_KEYS.FOLLOWS, []); } // [{followerId, followingId}]
function saveFollows(v) { store.set(DB_KEYS.FOLLOWS, v); }
function getNotifications() { return store.get(DB_KEYS.NOTIFICATIONS, []); }
function saveNotifications(v) { store.set(DB_KEYS.NOTIFICATIONS, v); }
function getCurrentUser() { return store.get(DB_KEYS.CURRENT_USER, null); }
function setCurrentUser(u) { store.set(DB_KEYS.CURRENT_USER, u); }

function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash.toString();
}

function findUser(userId) {
  return getUsers().find((u) => u.id === userId);
}

function defaultAvatar(name) {
  // Simple colored-initial SVG data URI so every user has an avatar even without uploading one
  const initial = (name || '?').charAt(0).toUpperCase();
  const colors = ['#1877f2', '#e34141', '#42b72a', '#f7b928', '#8e44ad', '#16a5a5'];
  const color = colors[Math.abs(simpleHash(name || '')) % colors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
    <rect width="100" height="100" fill="${color}"/>
    <text x="50" y="50" font-size="45" fill="#fff" text-anchor="middle" dy=".35em" font-family="Arial">${initial}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

// ---------- Auth screen switching ----------
function showRegister() {
  document.getElementById('loginBox').style.display = 'none';
  document.getElementById('registerBox').style.display = 'block';
}
function showLogin() {
  document.getElementById('registerBox').style.display = 'none';
  document.getElementById('loginBox').style.display = 'block';
}

function previewAvatar(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    registerAvatarData = e.target.result;
    const img = document.getElementById('registerAvatarPreview');
    img.src = registerAvatarData;
    img.style.display = 'block';
    document.getElementById('registerAvatarPlaceholder').style.display = 'none';
  };
  reader.readAsDataURL(file);
}

// ---------- Register ----------
function register() {
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim().toLowerCase();
  const password = document.getElementById('registerPassword').value;
  const bio = document.getElementById('registerBio').value.trim();
  const errorEl = document.getElementById('registerError');
  errorEl.textContent = '';

  if (!name || !email || !password) {
    errorEl.textContent = 'Please fill in all fields.';
    return;
  }
  if (password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters.';
    return;
  }

  const users = getUsers();
  if (users.some((u) => u.email === email)) {
    errorEl.textContent = 'An account with this email already exists.';
    return;
  }

  const newUser = {
    id: Date.now(),
    name,
    email,
    passwordHash: simpleHash(password),
    bio: bio || '',
    avatar: registerAvatarData || defaultAvatar(name)
  };
  users.push(newUser);
  saveUsers(users);

  setCurrentUser({ id: newUser.id, name: newUser.name, email: newUser.email });
  registerAvatarData = null;
  enterApp();
}

// ---------- Login ----------
function login() {
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');
  errorEl.textContent = '';

  const users = getUsers();
  const user = users.find((u) => u.email === email);

  if (!user || user.passwordHash !== simpleHash(password)) {
    errorEl.textContent = 'Invalid email or password.';
    return;
  }

  setCurrentUser({ id: user.id, name: user.name, email: user.email });
  enterApp();
}

function logout() {
  localStorage.removeItem(DB_KEYS.CURRENT_USER);
  document.getElementById('appScreen').style.display = 'none';
  document.getElementById('authScreen').style.display = 'block';
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPassword').value = '';
}

// ---------- Enter app ----------
function enterApp() {
  const user = getCurrentUser();
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('appScreen').style.display = 'block';

  const fullUser = findUser(user.id);
  document.getElementById('topbarAvatar').src = fullUser.avatar;

  applyTheme();
  navigateTo('feed');
  updateNotifBadge();
}

// ---------- Theme ----------
function applyTheme() {
  const theme = store.get(DB_KEYS.THEME, 'light');
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeToggleBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
}
function toggleTheme() {
  const theme = store.get(DB_KEYS.THEME, 'light');
  store.set(DB_KEYS.THEME, theme === 'dark' ? 'light' : 'dark');
  applyTheme();
}

// ---------- Navigation (simple client-side router) ----------
function navigateTo(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach((el) => (el.style.display = 'none'));
  document.getElementById(`view-${view}`).style.display = 'block';

  document.querySelectorAll('.nav-item').forEach((el) => el.classList.remove('active'));
  const navEl = document.querySelector(`.nav-item[data-view="${view}"]`);
  if (navEl) navEl.classList.add('active');

  if (view === 'feed') renderFeed();
  if (view === 'explore') renderExplore('');
  if (view === 'notifications') renderNotifications();
}

function viewOwnProfile() {
  const user = getCurrentUser();
  showProfile(user.id);
}

function showProfile(userId) {
  viewedProfileUserId = userId;
  currentView = 'profile';
  document.querySelectorAll('.view').forEach((el) => (el.style.display = 'none'));
  document.getElementById('view-profile').style.display = 'block';
  document.querySelectorAll('.nav-item').forEach((el) => el.classList.remove('active'));
  renderProfile(userId);
}

// ---------- Posts ----------
function handleNewPostImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    newPostImageData = e.target.result;
    document.getElementById('newPostImagePreview').src = newPostImageData;
    document.getElementById('newPostImagePreviewWrap').style.display = 'block';
  };
  reader.readAsDataURL(file);
}
function clearNewPostImage() {
  newPostImageData = null;
  document.getElementById('newPostImagePreviewWrap').style.display = 'none';
}

function createPost() {
  const content = document.getElementById('newPostContent').value.trim();
  if (!content && !newPostImageData) return;

  const user = getCurrentUser();
  const fullUser = findUser(user.id);
  const posts = getPosts();
  posts.unshift({
    id: Date.now(),
    userId: user.id,
    userName: fullUser.name,
    userAvatar: fullUser.avatar,
    content,
    image: newPostImageData,
    createdAt: new Date().toISOString(),
    likes: [],
    comments: []
  });
  savePosts(posts);
  document.getElementById('newPostContent').value = '';
  clearNewPostImage();
  renderFeed();
}

function deletePost(postId) {
  if (!confirm('Delete this post?')) return;
  let posts = getPosts();
  posts = posts.filter((p) => p.id !== postId);
  savePosts(posts);
  renderCurrentView();
}

function toggleLike(postId) {
  const user = getCurrentUser();
  const posts = getPosts();
  const post = posts.find((p) => p.id === postId);
  if (!post) return;

  const likeIndex = post.likes.indexOf(user.id);
  if (likeIndex === -1) {
    post.likes.push(user.id);
    if (post.userId !== user.id) {
      addNotification(post.userId, 'like', user.id, `${user.name} liked your post.`, postId);
    }
  } else {
    post.likes.splice(likeIndex, 1);
  }
  savePosts(posts);
  renderCurrentView();
}

function toggleComments(postId) {
  const el = document.getElementById(`comments-${postId}`);
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

function addComment(postId) {
  const input = document.getElementById(`commentInput-${postId}`);
  const content = input.value.trim();
  if (!content) return;

  const user = getCurrentUser();
  const posts = getPosts();
  const post = posts.find((p) => p.id === postId);
  if (!post) return;

  post.comments.push({
    id: Date.now(),
    userId: user.id,
    userName: user.name,
    content,
    createdAt: new Date().toISOString()
  });
  savePosts(posts);
  if (post.userId !== user.id) {
    addNotification(post.userId, 'comment', user.id, `${user.name} commented on your post.`, postId);
  }
  renderCurrentView();
}

function deleteComment(postId, commentId) {
  const posts = getPosts();
  const post = posts.find((p) => p.id === postId);
  if (!post) return;
  post.comments = post.comments.filter((c) => c.id !== commentId);
  savePosts(posts);
  renderCurrentView();
}

// ---------- Follow system ----------
function isFollowing(followerId, followingId) {
  return getFollows().some((f) => f.followerId === followerId && f.followingId === followingId);
}
function toggleFollow() {
  const user = getCurrentUser();
  const targetId = viewedProfileUserId;
  if (targetId === user.id) return;

  let follows = getFollows();
  if (isFollowing(user.id, targetId)) {
    follows = follows.filter((f) => !(f.followerId === user.id && f.followingId === targetId));
  } else {
    follows.push({ followerId: user.id, followingId: targetId });
    addNotification(targetId, 'follow', user.id, `${user.name} started following you.`, null);
  }
  saveFollows(follows);
  renderProfile(targetId);
}
function followerCount(userId) {
  return getFollows().filter((f) => f.followingId === userId).length;
}
function followingCount(userId) {
  return getFollows().filter((f) => f.followerId === userId).length;
}

// ---------- Notifications ----------
function addNotification(toUserId, type, fromUserId, message, postId) {
  const notifs = getNotifications();
  notifs.unshift({
    id: Date.now() + Math.random(),
    userId: toUserId,
    type,
    fromUserId,
    message,
    postId,
    read: false,
    createdAt: new Date().toISOString()
  });
  saveNotifications(notifs);
  updateNotifBadge();
}
function updateNotifBadge() {
  const user = getCurrentUser();
  if (!user) return;
  const unread = getNotifications().filter((n) => n.userId === user.id && !n.read).length;
  const badge = document.getElementById('notifBadge');
  if (unread > 0) {
    badge.textContent = unread;
    badge.style.display = 'inline-block';
  } else {
    badge.style.display = 'none';
  }
}

// ---------- Search / Explore ----------
function handleSearch() {
  const query = document.getElementById('searchInput').value.trim();
  navigateTo('explore');
  renderExplore(query);
}

function renderExplore(query) {
  const q = query.toLowerCase();
  const users = getUsers().filter((u) => !q || u.name.toLowerCase().includes(q));
  const posts = getPosts().filter((p) => q && p.content.toLowerCase().includes(q));
  const container = document.getElementById('exploreResults');

  let html = '';
  if (q) {
    html += `<h3 style="margin-bottom:8px;">People</h3>`;
  }
  if (users.length === 0 && q) {
    html += `<p class="empty-state">No people found.</p>`;
  } else {
    html += users.map((u) => `
      <div class="result-card" onclick="showProfile(${u.id})">
        <img class="avatar-img" src="${u.avatar}" />
        <div>
          <div class="result-name">${escapeHtml(u.name)}</div>
          <div class="result-sub">${escapeHtml(u.bio || 'No bio yet')}</div>
        </div>
      </div>
    `).join('');
  }

  if (q) {
    html += `<h3 style="margin:16px 0 8px;">Posts</h3>`;
    if (posts.length === 0) {
      html += `<p class="empty-state">No posts found.</p>`;
    } else {
      html += posts.map((p) => `
        <div class="result-card" onclick="navigateTo('feed')">
          <img class="avatar-img" src="${p.userAvatar}" />
          <div>
            <div class="result-name">${escapeHtml(p.userName)}</div>
            <div class="result-sub">${escapeHtml(p.content.slice(0, 80))}</div>
          </div>
        </div>
      `).join('');
    }
  }

  if (!q) {
    html = `<p class="empty-state">Start typing in the search bar above to find people or posts.</p>` + html;
  }

  container.innerHTML = html;
}

// ---------- Rendering ----------
function timeAgo(dateString) {
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function linkifyHashtags(text) {
  return escapeHtml(text).replace(/#(\w+)/g, '<span class="hashtag">#$1</span>');
}

function renderCurrentView() {
  if (currentView === 'feed') renderFeed();
  else if (currentView === 'explore') renderExplore(document.getElementById('searchInput').value.trim());
  else if (currentView === 'notifications') renderNotifications();
  else if (currentView === 'profile') renderProfile(viewedProfileUserId);
}

function renderPostCard(post, user) {
  const liked = post.likes.includes(user.id);
  const isOwner = post.userId === user.id;

  const commentsHtml = post.comments.map((c) => `
    <div class="comment">
      <div>
        <div class="name">${escapeHtml(c.userName)}</div>
        <div class="text">${escapeHtml(c.content)}</div>
      </div>
      ${c.userId === user.id ? `<button class="comment-delete" onclick="deleteComment(${post.id}, ${c.id})">✕</button>` : ''}
    </div>
  `).join('');

  return `
    <div class="card">
      <div class="post-header">
        <img class="avatar-img" src="${post.userAvatar}" onclick="showProfile(${post.userId})" style="cursor:pointer;" />
        <div class="post-meta">
          <div class="name" onclick="showProfile(${post.userId})">${escapeHtml(post.userName)}</div>
          <div class="time">${timeAgo(post.createdAt)}</div>
        </div>
      </div>
      ${post.content ? `<div class="post-content">${linkifyHashtags(post.content)}</div>` : ''}
      ${post.image ? `<img class="post-image" src="${post.image}" />` : ''}
      <div class="post-actions">
        <button class="action-btn ${liked ? 'liked' : ''}" onclick="toggleLike(${post.id})">
          ${liked ? '❤️ Liked' : '🤍 Like'} (${post.likes.length})
        </button>
        <button class="action-btn" onclick="toggleComments(${post.id})">
          💬 Comments (${post.comments.length})
        </button>
        ${isOwner ? `<button class="action-btn" onclick="deletePost(${post.id})">🗑️ Delete</button>` : ''}
      </div>
      <div class="comment-section" id="comments-${post.id}" style="display:none;">
        ${commentsHtml}
        <div class="comment-form">
          <input type="text" id="commentInput-${post.id}" placeholder="Write a comment..." />
          <button onclick="addComment(${post.id})">Post</button>
        </div>
      </div>
    </div>
  `;
}

function renderFeed() {
  const user = getCurrentUser();
  const posts = getPosts();
  const feedEl = document.getElementById('feed');

  if (posts.length === 0) {
    feedEl.innerHTML = '<p class="empty-state">No posts yet. Be the first to share something!</p>';
    return;
  }

  feedEl.innerHTML = posts.map((post) => renderPostCard(post, user)).join('');
}

function renderNotifications() {
  const user = getCurrentUser();
  const notifs = getNotifications()
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const container = document.getElementById('notificationsList');
  if (notifs.length === 0) {
    container.innerHTML = '<p class="empty-state">No notifications yet.</p>';
  } else {
    const icons = { like: '❤️', comment: '💬', follow: '👤' };
    container.innerHTML = notifs.map((n) => `
      <div class="notification-item ${n.read ? '' : 'unread'}">
        <span style="font-size:20px;">${icons[n.type] || '🔔'}</span>
        <span class="notification-text">${escapeHtml(n.message)}</span>
        <span class="notification-time">${timeAgo(n.createdAt)}</span>
      </div>
    `).join('');
  }

  // mark all as read
  const allNotifs = getNotifications();
  allNotifs.forEach((n) => { if (n.userId === user.id) n.read = true; });
  saveNotifications(allNotifs);
  updateNotifBadge();
}

function renderProfile(userId) {
  const currentUser = getCurrentUser();
  const profileUser = findUser(userId);
  if (!profileUser) return;

  document.getElementById('profileAvatar').src = profileUser.avatar;
  document.getElementById('profileName').textContent = profileUser.name;
  document.getElementById('profileBio').textContent = profileUser.bio || 'No bio yet.';
  document.getElementById('statFollowers').textContent = followerCount(userId);
  document.getElementById('statFollowing').textContent = followingCount(userId);

  const posts = getPosts().filter((p) => p.userId === userId);
  document.getElementById('statPosts').textContent = posts.length;

  const followBtn = document.getElementById('followBtn');
  const editBtn = document.getElementById('editProfileBtn');

  if (userId === currentUser.id) {
    followBtn.style.display = 'none';
    editBtn.style.display = 'inline-block';
  } else {
    editBtn.style.display = 'none';
    followBtn.style.display = 'inline-block';
    const following = isFollowing(currentUser.id, userId);
    followBtn.textContent = following ? 'Following' : 'Follow';
    followBtn.className = following ? 'following' : '';
  }

  const postsContainer = document.getElementById('profilePosts');
  if (posts.length === 0) {
    postsContainer.innerHTML = '<p class="empty-state">No posts yet.</p>';
  } else {
    postsContainer.innerHTML = posts.map((post) => renderPostCard(post, currentUser)).join('');
  }
}

// ---------- Edit profile modal ----------
function openEditProfile() {
  const user = getCurrentUser();
  const fullUser = findUser(user.id);
  document.getElementById('editName').value = fullUser.name;
  document.getElementById('editBio').value = fullUser.bio || '';
  document.getElementById('editAvatarPreview').src = fullUser.avatar;
  editAvatarData = null;
  document.getElementById('editProfileModal').style.display = 'flex';
}
function closeEditProfile() {
  document.getElementById('editProfileModal').style.display = 'none';
}
function previewEditAvatar(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    editAvatarData = e.target.result;
    document.getElementById('editAvatarPreview').src = editAvatarData;
  };
  reader.readAsDataURL(file);
}
function saveProfileEdits() {
  const name = document.getElementById('editName').value.trim();
  const bio = document.getElementById('editBio').value.trim();
  if (!name) return;

  const user = getCurrentUser();
  const users = getUsers();
  const fullUser = users.find((u) => u.id === user.id);
  fullUser.name = name;
  fullUser.bio = bio;
  if (editAvatarData) fullUser.avatar = editAvatarData;
  saveUsers(users);

  // keep author name/avatar on existing posts and comments in sync
  const posts = getPosts();
  posts.forEach((p) => {
    if (p.userId === user.id) {
      p.userName = name;
      p.userAvatar = fullUser.avatar;
    }
    p.comments.forEach((c) => {
      if (c.userId === user.id) c.userName = name;
    });
  });
  savePosts(posts);

  setCurrentUser({ id: user.id, name, email: user.email });
  document.getElementById('topbarAvatar').src = fullUser.avatar;

  closeEditProfile();
  renderProfile(user.id);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

// ---------- On page load ----------
window.onload = function () {
  const user = getCurrentUser();
  if (user && findUser(user.id)) {
    enterApp();
  } else {
    applyTheme();
  }
};
