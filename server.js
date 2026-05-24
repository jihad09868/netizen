import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON body parser
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create folders if they don't exist
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploads folder as static
app.use('/uploads', express.static(UPLOADS_DIR));

// Setup multer for image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'post-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

const POSTS_FILE = path.join(__dirname, 'posts.json');

// Helper to read posts
const getPosts = () => {
  if (!fs.existsSync(POSTS_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(POSTS_FILE, 'utf8');
    const posts = JSON.parse(data);
    // Ensure essential arrays exist
    return posts.map(post => ({
      ...post,
      lovedByDevices: post.lovedByDevices || [],
      savedByDevices: post.savedByDevices || [],
      comments: (post.comments || []).map(c => ({
        ...c,
        lovedByDevices: c.lovedByDevices || [],
        replies: c.replies || []
      }))
    }));
  } catch (err) {
    console.error('Error reading posts.json:', err);
    return [];
  }
};

// Helper to save posts
const savePosts = (posts) => {
  try {
    fs.writeFileSync(POSTS_FILE, JSON.stringify(posts, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing to posts.json:', err);
  }
};

// Telegram Config
const TG_TOKEN = '8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU';
const TG_DEST = '6808227699'; // Telegram chat/channel ID
const TG_BASE = `https://api.telegram.org/bot${TG_TOKEN}`;

// Format timestamp helper (12 hours format: e.g., 2026-05-24 02:15:00 PM)
const getFormattedTimestamp = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';

  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const strHours = String(hours).padStart(2, '0');

  return `${year}-${month}-${day} ${strHours}:${minutes}:${seconds} ${ampm}`;
};

// GET all posts
app.get('/api/posts', (req, res) => {
  res.json(getPosts());
});

let clients = [];

// SSE Event Stream for real-time updates
app.get('/api/posts/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send current posts immediately on connection
  res.write(`data: ${JSON.stringify(getPosts())}\n\n`);

  clients.push(res);

  req.on('close', () => {
    clients = clients.filter(c => c !== res);
  });
});

const broadcastPosts = () => {
  const posts = getPosts();
  const data = JSON.stringify(posts);
  clients.forEach(client => {
    try {
      client.write(`data: ${data}\n\n`);
    } catch (err) {
      // client might have disconnected
    }
  });
};

// POST a new anonymous post
app.post('/api/posts', upload.single('image'), async (req, res) => {
  try {
    const caption = req.body.caption || '';
    const hasImage = !!req.file;
    const timestampStr = getFormattedTimestamp();
    const isoString = new Date().toISOString();

    // Create a new post item for the local feed DB
    const newPost = {
      id: 'p-' + Date.now() + '-' + Math.round(Math.random() * 1000),
      username: 'Auther', // Override all post usernames to "Auther" as requested
      initials: 'N',
      timestamp: timestampStr,
      caption: caption,
      lovedByDevices: [],
      savedByDevices: [],
      loves: 0,
      views: 1,
      comments: []
    };

    if (hasImage) {
      newPost.imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    }

    // Save to local posts.json
    const posts = getPosts();
    posts.unshift(newPost);
    savePosts(posts);
    broadcastPosts();

    // Build JSON metadata for Telegram upload
    const jsonMetadata = {
      caption: caption,
      timestamp: isoString,
      anonymous: true
    };

    const telegramCaption = `👤 *New Anonymous Post (NetizeN B)*\n\n` +
      `📝 *Caption:* ${caption || 'No caption'}\n` +
      `🕒 *Timestamp:* \`${timestampStr}\`\n\n` +
      `⚙️ *Post JSON:*\n\`\`\`json\n${JSON.stringify(jsonMetadata, null, 2)}\n\`\`\``;

    // Direct upload of the image file to Telegram
    if (hasImage) {
      const filePath = req.file.path;
      const { default: FormData } = await import('form-data');
      const form = new FormData();
      form.append('chat_id', TG_DEST);
      form.append('photo', fs.createReadStream(filePath));
      form.append('caption', telegramCaption);
      form.append('parse_mode', 'Markdown');

      console.log('Sending direct photo and JSON metadata to Telegram...');
      const response = await fetch(`${TG_BASE}/sendPhoto`, {
        method: 'POST',
        body: form,
        headers: form.getHeaders()
      });
      const responseJson = await response.json();
      console.log('Telegram response:', responseJson);
    } else {
      // No image, send as normal text message
      console.log('Sending text-only post to Telegram...');
      const response = await fetch(`${TG_BASE}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TG_DEST,
          text: telegramCaption,
          parse_mode: 'Markdown'
        })
      });
      const responseJson = await response.json();
      console.log('Telegram response:', responseJson);
    }

    res.status(201).json(newPost);
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ error: 'Failed to create post. Please try again.' });
  }
});

// React interaction endpoints with device-unique handling
app.post('/api/posts/:id/love', (req, res) => {
  const { id } = req.params;
  const { deviceId } = req.body;
  if (!deviceId) {
    return res.status(400).json({ error: 'deviceId is required' });
  }

  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  if (post) {
    const index = post.lovedByDevices.indexOf(deviceId);
    if (index > -1) {
      // Toggle off (unlove)
      post.lovedByDevices.splice(index, 1);
    } else {
      // Toggle on (love)
      post.lovedByDevices.push(deviceId);
    }
    post.loves = post.lovedByDevices.length;
    savePosts(posts);
    broadcastPosts();
    return res.json(post);
  }
  res.status(404).json({ error: 'Post not found' });
});

app.post('/api/posts/:id/save', (req, res) => {
  const { id } = req.params;
  const { deviceId } = req.body;
  if (!deviceId) {
    return res.status(400).json({ error: 'deviceId is required' });
  }

  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  if (post) {
    const index = post.savedByDevices.indexOf(deviceId);
    if (index > -1) {
      post.savedByDevices.splice(index, 1);
    } else {
      post.savedByDevices.push(deviceId);
    }
    savePosts(posts);
    broadcastPosts();
    return res.json(post);
  }
  res.status(404).json({ error: 'Post not found' });
});

app.post('/api/posts/:id/view', (req, res) => {
  const { id } = req.params;
  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  if (post) {
    post.views += 1;
    savePosts(posts);
    broadcastPosts();
    return res.json(post);
  }
  res.status(404).json({ error: 'Post not found' });
});

// REAL TIME COMMENTS ENDPOINTS
app.post('/api/posts/:id/comments', (req, res) => {
  const { id } = req.params;
  const { text, deviceId } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Comment text is required' });
  }

  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  if (post) {
    const newComment = {
      id: 'c-' + Date.now() + '-' + Math.round(Math.random() * 1000),
      author: 'Auther', // Profile name is Auther as requested
      text: text,
      timestamp: getFormattedTimestamp(),
      lovedByDevices: [],
      replies: []
    };
    post.comments.push(newComment);
    savePosts(posts);
    broadcastPosts();
    return res.json(post);
  }
  res.status(404).json({ error: 'Post not found' });
});

// Comment loving (device unique)
app.post('/api/posts/:id/comments/:commentId/love', (req, res) => {
  const { id, commentId } = req.params;
  const { deviceId } = req.body;
  if (!deviceId) {
    return res.status(400).json({ error: 'deviceId is required' });
  }

  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  if (post) {
    const comment = post.comments.find(c => c.id === commentId);
    if (comment) {
      const index = comment.lovedByDevices.indexOf(deviceId);
      if (index > -1) {
        comment.lovedByDevices.splice(index, 1);
      } else {
        comment.lovedByDevices.push(deviceId);
      }
      savePosts(posts);
      broadcastPosts();
      return res.json(post);
    }
  }
  res.status(404).json({ error: 'Post or Comment not found' });
});

// Reply to comment
app.post('/api/posts/:id/comments/:commentId/replies', (req, res) => {
  const { id, commentId } = req.params;
  const { text, deviceId } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Reply text is required' });
  }

  const posts = getPosts();
  const post = posts.find(p => p.id === id);
  if (post) {
    const comment = post.comments.find(c => c.id === commentId);
    if (comment) {
      const newReply = {
        id: 'r-' + Date.now() + '-' + Math.round(Math.random() * 1000),
        author: 'Auther', // Profile name is Auther as requested
        text: text,
        timestamp: getFormattedTimestamp(),
        lovedByDevices: []
      };
      comment.replies.push(newReply);
      savePosts(posts);
      broadcastPosts();
      return res.json(post);
    }
  }
  res.status(404).json({ error: 'Post or Comment not found' });
});

app.listen(PORT, () => {
  console.log(`NetizeN B Server running on port ${PORT}`);
});
