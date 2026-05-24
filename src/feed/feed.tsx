/**
 * NetizeN B — feed.tsx
 * Premium Social Feed · Threads-style Post Bubbles · Telegram-style Nav
 * ─────────────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import './feed.css';
import profileLogo from '../profile-logo/logo.png';
import CreatePanel from './new';
import PostBubble from './bubble';
import type { Post } from './bubble';

/* ═══════════════════════════════════════════
   TELEGRAM BOT CONFIG
   ═══════════════════════════════════════════ */
const TG_TOKEN = '8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU';
const TG_DEST  = 6808227699;
const TG_BASE  = `https://api.telegram.org/bot${TG_TOKEN}`;

async function tgSend(payload: Record<string, unknown>): Promise<void> {
  try {
    await fetch(`${TG_BASE}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TG_DEST, ...payload }),
    });
  } catch { /* silent */ }
}

function tgPushEvent(event: string, data: Record<string, unknown>): void {
  const lines: string[] = [
    `*📡 NetizeN B · ${event}*`,
    `🕐 \`${new Date().toISOString()}\``,
    ...Object.entries(data).map(([k, v]) => `• *${k}:* \`${v}\``),
  ];
  void tgSend({ text: lines.join('\n'), parse_mode: 'Markdown' });
}

/* Icons */
const IconFeed = ({ active }: { active?: boolean }) => (
  <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    {active ? (
      <>
        <rect x="3" y="3" width="9" height="9" rx="2.5" fill="currentColor"/>
        <rect x="16" y="3" width="9" height="9" rx="2.5" fill="currentColor"/>
        <rect x="3" y="16" width="9" height="9" rx="2.5" fill="currentColor"/>
        <rect x="16" y="16" width="9" height="9" rx="2.5" fill="currentColor"/>
      </>
    ) : (
      <>
        <rect x="3" y="3" width="9" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.8" fill="none"/>
        <rect x="16" y="3" width="9" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.8" fill="none"/>
        <rect x="3" y="16" width="9" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.8" fill="none"/>
        <rect x="16" y="16" width="9" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.8" fill="none"/>
      </>
    )}
  </svg>
);

const IconSearch = ({ active }: { active?: boolean }) => (
  <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="7.5"
      stroke="currentColor"
      strokeWidth={active ? "2.2" : "1.8"}
      fill={active ? "rgba(25,25,25,0.08)" : "none"}
    />
    <path d="M18 18L24 24" stroke="currentColor" strokeWidth={active ? "2.4" : "2"} strokeLinecap="round"/>
  </svg>
);

const IconCreate = () => (
  <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="1.5" y="1.5" width="25" height="25" rx="8" fill="url(#grad-create)" stroke="rgba(25,25,25,0.15)" strokeWidth="1"/>
    <path d="M14 8.5V19.5M8.5 14H19.5" stroke="#D1D1D1" strokeWidth="2.2" strokeLinecap="round"/>
    <defs>
      <linearGradient id="grad-create" x1="1.5" y1="1.5" x2="26.5" y2="26.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#191919"/>
        <stop offset="1" stopColor="#3a3a3a"/>
      </linearGradient>
    </defs>
  </svg>
);

const IconMessages = ({ active }: { active?: boolean }) => (
  <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    {active ? (
      <path
        d="M4 5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-5 4V5z"
        fill="currentColor"
      />
    ) : (
      <path
        d="M4 5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9l-5 4V5z"
        stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none"
      />
    )}
  </svg>
);

const IconSave = ({ active }: { active?: boolean }) => (
  <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    {active ? (
      <path d="M6 3h16a1 1 0 0 1 1 1v20l-9-6-9 6V4a1 1 0 0 1 1-1z" fill="currentColor"/>
    ) : (
      <path d="M6 3h16a1 1 0 0 1 1 1v20l-9-6-9 6V4a1 1 0 0 1 1-1z"
        stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="none"
      />
    )}
  </svg>
);

const IconHeart = ({ filled }: { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '16px', height: '16px' }}>
    <path
      d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconReply = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
    <polyline points="9 17 4 12 9 7" />
    <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
  </svg>
);

/* Skeleton Card Loader */
const SkeletonCard = ({ delay = 0 }: { delay?: number }) => (
  <div className="cb-skel-card" style={{ animationDelay: `${delay}ms` }}>
    <div className="cb-skel-header">
      <div className="cb-skel cb-skel-avatar" />
      <div className="cb-skel-lines">
        <div className="cb-skel cb-skel-line-a" />
        <div className="cb-skel cb-skel-line-b" />
      </div>
    </div>
    <div className="cb-skel cb-skel-image" />
    <div className="cb-skel-body">
      <div className="cb-skel cb-skel-text-a" />
      <div className="cb-skel cb-skel-text-b" />
    </div>
    <div className="cb-skel-actions">
      <div className="cb-skel cb-skel-act" />
      <div className="cb-skel cb-skel-act" />
      <div className="cb-skel cb-skel-act" />
    </div>
  </div>
);

/* Search Panel */
const SearchPanel = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div className="cb-search-panel" id="cb-search-panel">
    <div className="cb-search-inner">
      <div className="cb-search-wrap">
        <IconSearch />
        <input
          id="cb-search-input"
          type="search"
          className="cb-search-input"
          placeholder="Search posts or text..."
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-label="Search"
          autoFocus
        />
      </div>
    </div>
    <div className="cb-search-hint">
      <span>Search caption keywords or Author attachments</span>
    </div>
  </div>
);

/* Empty state panels */
const MessagesPanel = () => (
  <div className="cb-empty-panel" id="cb-messages-panel">
    <div className="cb-empty-icon">
      <IconMessages active />
    </div>
    <div className="cb-empty-title">Messages</div>
    <div className="cb-empty-sub">Your anonymous direct messages will appear here.</div>
  </div>
);

const SavedEmpty = () => (
  <div className="cb-empty-panel" id="cb-saved-empty">
    <div className="cb-empty-icon">
      <IconSave active />
    </div>
    <div className="cb-empty-title">No saved posts yet</div>
    <div className="cb-empty-sub">Bookmark posts to collect and save them here.</div>
  </div>
);

type Tab = 'feed' | 'search' | 'create' | 'messages' | 'save';

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('feed');
  const [searchVal, setSearchVal] = useState('');
  const [detailPost, setDetailPost] = useState<Post | null>(null);
  const [commentText, setCommentText] = useState('');
  const [replyTargetCommentId, setReplyTargetCommentId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const feedRef = useRef<HTMLDivElement>(null);

  // Generate or retrieve persistent deviceId
  const getDeviceId = () => {
    let id = localStorage.getItem('netizen_b_device_id');
    if (!id) {
      id = 'netizen-device-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
      localStorage.setItem('netizen_b_device_id', id);
    }
    return id;
  };
  const [deviceId] = useState<string>(getDeviceId());

  // Fetch posts from API
  const fetchPosts = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/posts');
      if (response.ok) {
        const data = await response.json();
        setPosts(data);
        // Keep the detailed post details updated live if looking at it
        if (detailPost) {
          const freshDetail = data.find((p: Post) => p.id === detailPost.id);
          if (freshDetail) {
            setDetailPost(freshDetail);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch posts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Setup mount effect and handle localStorage to prevent bot spam on reloads
  useEffect(() => {
    fetchPosts();

    // Check if session start notification has been sent during this browser session
    const isSessionActive = localStorage.getItem('netizen_session_active');
    if (!isSessionActive) {
      localStorage.setItem('netizen_session_active', 'true');
      void tgPushEvent('Session Start', {
        user_agent: navigator.userAgent.slice(0, 80),
        device_id: deviceId
      });
    }

    // Set up SSE EventSource for real-time post sync
    const eventSource = new EventSource('http://localhost:5000/api/posts/events');

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setPosts(data);
      } catch (err) {
        console.error('Failed to parse SSE data:', err);
      }
    };

    eventSource.onerror = (err) => {
      console.error('SSE Error:', err);
    };

    return () => {
      eventSource.close();
    };
  }, [deviceId]);

  // Keep the detailed post updated when posts change
  useEffect(() => {
    if (detailPost) {
      const freshDetail = posts.find(p => p.id === detailPost.id);
      if (freshDetail) {
        setDetailPost(freshDetail);
      }
    }
  }, [posts, detailPost]);

  // Handle post loving (Device unique)
  const handleLove = useCallback(async (id: string) => {
    // Optimistic toggle to feel instantaneous
    setPosts(prev => prev.map(p => {
      if (p.id !== id) return p;
      const alreadyLoved = p.lovedByDevices.includes(deviceId);
      const newLovedBy = alreadyLoved 
        ? p.lovedByDevices.filter(d => d !== deviceId) 
        : [...p.lovedByDevices, deviceId];
      return { ...p, lovedByDevices: newLovedBy, loves: newLovedBy.length };
    }));

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${id}/love`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId })
      });
      if (response.ok) {
        const updatedPost = await response.json();
        setPosts(prev => prev.map(p => p.id === id ? updatedPost : p));
        if (detailPost && detailPost.id === id) {
          setDetailPost(updatedPost);
        }
      }
    } catch (err) {
      console.error('Failed to submit love reaction:', err);
    }
  }, [deviceId, detailPost]);

  // Handle post bookmarking
  const handleSave = useCallback(async (id: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id !== id) return p;
      const alreadySaved = p.savedByDevices.includes(deviceId);
      const newSavedBy = alreadySaved 
        ? p.savedByDevices.filter(d => d !== deviceId) 
        : [...p.savedByDevices, deviceId];
      return { ...p, savedByDevices: newSavedBy };
    }));

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${id}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId })
      });
      if (response.ok) {
        const updatedPost = await response.json();
        setPosts(prev => prev.map(p => p.id === id ? updatedPost : p));
        if (detailPost && detailPost.id === id) {
          setDetailPost(updatedPost);
        }
      }
    } catch (err) {
      console.error('Failed to save post status:', err);
    }
  }, [deviceId, detailPost]);

  // Handle post view increment
  const handleView = useCallback(async (id: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/posts/${id}/view`, { method: 'POST' });
      if (response.ok) {
        const updatedPost = await response.json();
        setPosts(prev => prev.map(p => p.id === id ? updatedPost : p));
      }
    } catch (err) {
      // Local fallback
      setPosts(prev => prev.map(p => p.id === id ? { ...p, views: p.views + 1 } : p));
    }
  }, []);

  // Show detailed comment view screen and log view increment
  const handleCommentBtnClick = (post: Post) => {
    setDetailPost(post);
    handleView(post.id);
  };

  // Submit a comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !detailPost) return;

    const originalCommentText = commentText;
    setCommentText('');

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${detailPost.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: originalCommentText, deviceId })
      });
      if (response.ok) {
        const updatedPost = await response.json();
        setPosts(prev => prev.map(p => p.id === detailPost.id ? updatedPost : p));
        setDetailPost(updatedPost);
        void tgPushEvent('New Comment', { post_id: detailPost.id, comment: originalCommentText });
      }
    } catch (err) {
      console.error('Failed to submit comment:', err);
      setCommentText(originalCommentText);
    }
  };

  // Love a comment
  const handleLoveComment = async (commentId: string) => {
    if (!detailPost) return;

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${detailPost.id}/comments/${commentId}/love`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId })
      });
      if (response.ok) {
        const updatedPost = await response.json();
        setPosts(prev => prev.map(p => p.id === detailPost.id ? updatedPost : p));
        setDetailPost(updatedPost);
      }
    } catch (err) {
      console.error('Failed to love comment:', err);
    }
  };

  // Add reply to comment
  const handleAddReply = async (commentId: string) => {
    if (!replyText.trim() || !detailPost) return;

    const originalReplyText = replyText;
    setReplyText('');
    setReplyTargetCommentId(null);

    try {
      const response = await fetch(`http://localhost:5000/api/posts/${detailPost.id}/comments/${commentId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: originalReplyText, deviceId })
      });
      if (response.ok) {
        const updatedPost = await response.json();
        setPosts(prev => prev.map(p => p.id === detailPost.id ? updatedPost : p));
        setDetailPost(updatedPost);
        void tgPushEvent('New Comment Reply', { post_id: detailPost.id, comment_id: commentId, reply: originalReplyText });
      }
    } catch (err) {
      console.error('Failed to submit reply:', err);
      setReplyText(originalReplyText);
    }
  };

  const handlePostSuccess = () => {
    setActiveTab('feed');
    fetchPosts();
  };

  /* Filter lists */
  const filtered = searchVal.trim()
    ? posts.filter(p =>
        p.caption.toLowerCase().includes(searchVal.toLowerCase())
      )
    : posts;

  const displayPosts = activeTab === 'save' 
    ? filtered.filter(p => p.savedByDevices.includes(deviceId)) 
    : filtered;

  const handleTabClick = (tab: Tab) => {
    setDetailPost(null); // Back to feed
    setActiveTab(tab);
    if (tab === 'feed' && feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="cb-shell" id="cb-shell">

      {/* ── TOP BAR ── */}
      <header className="cb-topbar" id="cb-topbar">
        <div className="cb-brand-wrapper">
          <div className="cb-brand" aria-label="NetizeN B">NetizeN B</div>
        </div>
        <div className="cb-topbar-right">
          <div className="cb-online-dot" title="Online" />
        </div>
      </header>

      {/* ── MAIN CONTENT AREA ── */}
      <main
        className="cb-feed-area"
        id="cb-feed-area"
        ref={feedRef}
        role="main"
        aria-label="Feed"
      >
        <div className="cb-feed-inner" id="cb-feed-inner">

          {/* DEDICATED REAL COMMENTS VIEW */}
          {detailPost ? (
            <div className="cb-detail-screen">
              <button className="cb-detail-back-btn" onClick={() => setDetailPost(null)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>Back to feed</span>
              </button>

              {/* Display the full post bubble inside comment view */}
              <div className="cb-detail-parent-bubble">
                <PostBubble 
                  post={detailPost}
                  deviceId={deviceId}
                  onLove={handleLove}
                  onSave={handleSave}
                  onCommentClick={() => {}} // Already on detailed view
                />
              </div>

              {/* COMMENTS SECTION */}
              <div className="cb-detail-comments-section">
                <h3 className="cb-comments-header">Comments ({detailPost.comments.length})</h3>
                
                <div className="cb-comments-list">
                  {detailPost.comments.length === 0 ? (
                    <div className="cb-comments-empty">
                      <span>No comments yet. Start the conversation!</span>
                    </div>
                  ) : (
                    detailPost.comments.map(comment => {
                      const isCommentLoved = comment.lovedByDevices.includes(deviceId);
                      return (
                        <div key={comment.id} className="cb-detail-comment-card">
                          <div className="cb-comment-header-row">
                            <div className="cb-comment-user-info">
                              <div className="cb-comment-avatar-wrapper">
                                <img src={profileLogo} alt="Author avatar" className="cb-comment-avatar-img" />
                              </div>
                              <span className="cb-comment-card-author">{comment.author}</span>
                              <span className="cb-comment-card-time">{comment.timestamp}</span>
                            </div>
                          </div>

                          <p className="cb-comment-card-text">{comment.text}</p>

                          {/* Comment Interactions */}
                          <div className="cb-comment-card-actions">
                            <button 
                              className={`cb-comment-action-btn${isCommentLoved ? ' loved' : ''}`}
                              onClick={() => handleLoveComment(comment.id)}
                            >
                              <IconHeart filled={isCommentLoved} />
                              <span>{comment.lovedByDevices.length}</span>
                            </button>
                            <button 
                              className="cb-comment-action-btn"
                              onClick={() => {
                                setReplyTargetCommentId(replyTargetCommentId === comment.id ? null : comment.id);
                                setReplyText('');
                              }}
                            >
                              <IconReply />
                              <span>Reply</span>
                            </button>
                          </div>

                          {/* Nested Replies Listing */}
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="cb-replies-list">
                              {comment.replies.map(reply => (
                                <div key={reply.id} className="cb-reply-card">
                                  <div className="cb-comment-user-info">
                                    <div className="cb-comment-avatar-wrapper" style={{ width: '20px', height: '20px' }}>
                                      <img src={profileLogo} alt="Author avatar" className="cb-comment-avatar-img" />
                                    </div>
                                    <span className="cb-comment-card-author" style={{ fontSize: '11.5px' }}>{reply.author}</span>
                                    <span className="cb-comment-card-time">{reply.timestamp}</span>
                                  </div>
                                  <p className="cb-reply-card-text">{reply.text}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Inline Reply Input */}
                          {replyTargetCommentId === comment.id && (
                            <div className="cb-reply-input-wrapper">
                              <input 
                                type="text"
                                className="cb-reply-text-input"
                                placeholder="Write a reply..."
                                value={replyText}
                                onChange={e => setReplyText(e.target.value)}
                              />
                              <button 
                                className={`cb-reply-submit-btn${replyText.trim() ? ' active' : ''}`}
                                onClick={() => handleAddReply(comment.id)}
                                disabled={!replyText.trim()}
                              >
                                Send
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Comment composer Form */}
                <form className="cb-comment-composer" onSubmit={handleAddComment}>
                  <div className="cb-comment-composer-inner">
                    <input 
                      type="text"
                      className="cb-comment-composer-input"
                      placeholder="Add an anonymous comment..."
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                    />
                    <button 
                      type="submit" 
                      className={`cb-comment-composer-btn${commentText.trim() ? ' active' : ''}`}
                      disabled={!commentText.trim()}
                    >
                      Post
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <>
              {/* ── FEED TAB ── */}
              {activeTab === 'feed' && (
                <>
                  {loading ? (
                    <>
                      <SkeletonCard delay={0} />
                      <SkeletonCard delay={60} />
                      <SkeletonCard delay={120} />
                    </>
                  ) : (
                    <>
                      {displayPosts.map(post => (
                        <PostBubble
                          key={post.id}
                          post={post}
                          deviceId={deviceId}
                          onLove={handleLove}
                          onSave={handleSave}
                          onCommentClick={handleCommentBtnClick}
                        />
                      ))}
                      {displayPosts.length > 0 ? (
                        <div className="cb-end-feed">
                          <span>You're all caught up ✓</span>
                        </div>
                      ) : (
                        <div className="cb-end-feed">
                          <span>No anonymous posts yet. Be the first!</span>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {/* ── SEARCH TAB ── */}
              {activeTab === 'search' && (
                <>
                  <SearchPanel value={searchVal} onChange={setSearchVal} />
                  {searchVal.trim() && (
                    <>
                      {filtered.length === 0 ? (
                        <div className="cb-end-feed"><span>No results found</span></div>
                      ) : (
                        filtered.map(post => (
                          <PostBubble
                            key={post.id}
                            post={post}
                            deviceId={deviceId}
                            onLove={handleLove}
                            onSave={handleSave}
                            onCommentClick={handleCommentBtnClick}
                          />
                        ))
                      )}
                    </>
                  )}
                </>
              )}

              {/* ── CREATE TAB ── */}
              {activeTab === 'create' && <CreatePanel onPostSuccess={handlePostSuccess} />}

              {/* ── MESSAGES TAB ── */}
              {activeTab === 'messages' && <MessagesPanel />}

              {/* ── SAVE TAB ── */}
              {activeTab === 'save' && (
                <>
                  {displayPosts.length === 0 ? (
                    <SavedEmpty />
                  ) : (
                    displayPosts.map(post => (
                      <PostBubble
                        key={post.id}
                        post={post}
                        deviceId={deviceId}
                        onLove={handleLove}
                        onSave={handleSave}
                        onCommentClick={handleCommentBtnClick}
                      />
                    ))
                  )}
                </>
              )}
            </>
          )}

        </div>
      </main>

      {/* ── BOTTOM NAV (Telegram-style rounded pill) ── */}
      <nav className="cb-botbar" id="cb-botbar" aria-label="Main navigation">
        <div className="cb-nav-pill">

          <button
            id="nav-feed"
            className={`cb-nav-btn${activeTab === 'feed' ? ' active' : ''}`}
            onClick={() => handleTabClick('feed')}
            aria-label="Feed"
            aria-current={activeTab === 'feed' ? 'page' : undefined}
          >
            <span className="cb-nav-icon"><IconFeed active={activeTab === 'feed'} /></span>
            <span className="cb-nav-label">Feed</span>
          </button>

          <button
            id="nav-search"
            className={`cb-nav-btn${activeTab === 'search' ? ' active' : ''}`}
            onClick={() => handleTabClick('search')}
            aria-label="Search"
            aria-current={activeTab === 'search' ? 'page' : undefined}
          >
            <span className="cb-nav-icon"><IconSearch active={activeTab === 'search'} /></span>
            <span className="cb-nav-label">Search</span>
          </button>

          <button
            id="nav-create"
            className={`cb-nav-btn cb-nav-create${activeTab === 'create' ? ' active' : ''}`}
            onClick={() => handleTabClick('create')}
            aria-label="Create post"
            aria-current={activeTab === 'create' ? 'page' : undefined}
          >
            <span className="cb-nav-icon cb-create-icon"><IconCreate /></span>
          </button>

          <button
            id="nav-messages"
            className={`cb-nav-btn${activeTab === 'messages' ? ' active' : ''}`}
            onClick={() => handleTabClick('messages')}
            aria-label="Messages"
            aria-current={activeTab === 'messages' ? 'page' : undefined}
          >
            <span className="cb-nav-icon"><IconMessages active={activeTab === 'messages'} /></span>
            <span className="cb-nav-label">Messages</span>
          </button>

          <button
            id="nav-save"
            className={`cb-nav-btn${activeTab === 'save' ? ' active' : ''}`}
            onClick={() => handleTabClick('save')}
            aria-label="Saved"
            aria-current={activeTab === 'save' ? 'page' : undefined}
          >
            <span className="cb-nav-icon"><IconSave active={activeTab === 'save'} /></span>
            <span className="cb-nav-label">Saved</span>
          </button>

        </div>
      </nav>

    </div>
  );
}
