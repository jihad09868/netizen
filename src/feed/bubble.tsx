import { useState } from 'react';
import './bubble.css';
import profileLogo from '../profile-logo/logo.png';

// Interfaces matching backend models
export interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  lovedByDevices: string[];
  replies: any[];
}

export interface Post {
  id: string;
  username: string;
  initials: string;
  timestamp: string;
  imageUrl?: string;
  caption: string;
  lovedByDevices: string[];
  savedByDevices: string[];
  loves: number;
  views: number;
  comments: Comment[];
}

interface PostCardProps {
  post: Post;
  deviceId: string;
  onLove: (id: string) => void;
  onSave: (id: string) => void;
  onCommentClick: (post: Post) => void;
}

/* Icons */
const IconHeart = ({ filled }: { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
      fill={filled ? '#191919' : 'none'}
      stroke={filled ? '#191919' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconComment = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
      stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" fill="none"
    />
  </svg>
);

const IconEye = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6"/>
  </svg>
);

const IconBookmark = ({ filled }: { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"
    />
  </svg>
);

const IconDownload = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const IconClose = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export default function PostBubble({ post, deviceId, onLove, onSave, onCommentClick }: PostCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const captionLimit = 120;
  const isLong = post.caption.length > captionLimit;

  // Enforce one love/save unique status per device
  const isLoved = post.lovedByDevices.includes(deviceId);
  const isSaved = post.savedByDevices.includes(deviceId);

  // Premium image downloader
  const handleDownload = async (e: React.MouseEvent, url: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);

    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = url.split('/').pop() || `netizen_b_post_${post.id}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('Failed to download image natively:', error);
      // Fallback
      window.open(url, '_blank');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <article className="cb-post-bubble" id={`post-${post.id}`}>
        {/* Left column — profile avatar + thread line */}
        <div className="cb-post-left">
          <div className="cb-post-avatar-wrapper">
            <img src={profileLogo} alt="Author avatar" className="cb-profile-avatar-img" />
          </div>
          {post.comments.length > 0 && <div className="cb-thread-line" />}
        </div>

        {/* Right column — content */}
        <div className="cb-post-right">
          {/* Header */}
          <div className="cb-post-header">
            <div className="cb-post-meta">
              <span className="cb-post-username">Auther</span> {/* Forced display name: Auther */}
              <span className="cb-post-timestamp">{post.timestamp}</span>
            </div>
            {/* 3-dot options menu REMOVED as requested */}
          </div>

          {/* Caption */}
          <div className="cb-post-body">
            <p className="cb-post-caption">
              {isLong && !expanded ? (
                <>
                  {post.caption.slice(0, captionLimit)}…
                  <span
                    className="cb-caption-more"
                    onClick={() => setExpanded(true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && setExpanded(true)}
                  >
                    more
                  </span>
                </>
              ) : (
                post.caption
              )}
            </p>
          </div>

          {/* Post Image */}
          {post.imageUrl && (
            <div className="cb-post-image-wrap" onClick={() => setShowLightbox(true)}>
              <img
                src={post.imageUrl}
                alt="Post attachment"
                loading="lazy"
                decoding="async"
              />
            </div>
          )}

          {/* Action Row */}
          <div className="cb-post-actions">
            <button
              id={`love-btn-${post.id}`}
              className={`cb-action-btn${isLoved ? ' loved' : ''}`}
              onClick={() => onLove(post.id)}
              aria-label={`Love · ${formatCount(post.loves)}`}
              aria-pressed={isLoved}
            >
              <IconHeart filled={isLoved} />
              <span className="cb-action-count">{formatCount(post.loves)}</span>
            </button>

            <button
              id={`comment-btn-${post.id}`}
              className="cb-action-btn"
              onClick={() => onCommentClick(post)}
              aria-label={`Comments · ${post.comments.length}`}
            >
              <IconComment />
              <span className="cb-action-count">{post.comments.length > 0 ? post.comments.length : ''}</span>
            </button>

            <div className="cb-action-spacer" />

            {/* View counter */}
            <div className="cb-view-count" aria-label={`${formatCount(post.views)} views`}>
              <IconEye />
              <span>{formatCount(post.views)}</span>
            </div>

            <button
              id={`save-btn-${post.id}`}
              className={`cb-action-btn${isSaved ? ' saved' : ''}`}
              onClick={() => onSave(post.id)}
              aria-label={isSaved ? 'Unsave' : 'Save'}
              aria-pressed={isSaved}
            >
              <IconBookmark filled={isSaved} />
            </button>
          </div>

          {/* Comments preview (thread row) */}
          {post.comments.length > 0 && (
            <div className="cb-comments-preview" onClick={() => onCommentClick(post)}>
              {post.comments.slice(0, 2).map(c => (
                <div key={c.id} className="cb-comment-row">
                  <div className="cb-comment-avatar-wrapper">
                    <img src={profileLogo} alt="Comment avatar" className="cb-comment-avatar-img" />
                  </div>
                  <div className="cb-comment-bubble">
                    <span className="cb-comment-author">{c.author}</span>
                    {c.text}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* FULL-SCREEN LIGHTBOX MODAL */}
      {showLightbox && post.imageUrl && (
        <div className="cb-lightbox-overlay" onClick={() => setShowLightbox(false)}>
          <div className="cb-lightbox-header" onClick={e => e.stopPropagation()}>
            <button 
              className="cb-lightbox-action-btn"
              onClick={(e) => handleDownload(e, post.imageUrl!)}
              title="Download image"
              disabled={downloading}
            >
              {downloading ? (
                <div className="cb-lightbox-spinner"></div>
              ) : (
                <IconDownload />
              )}
            </button>
            <button 
              className="cb-lightbox-action-btn"
              onClick={() => setShowLightbox(false)}
              title="Close modal"
            >
              <IconClose />
            </button>
          </div>

          <div className="cb-lightbox-content" onClick={e => e.stopPropagation()}>
            <img 
              src={post.imageUrl} 
              alt="Expanded view" 
              className="cb-lightbox-image" 
              onDoubleClick={(e) => handleDownload(e, post.imageUrl!)}
            />
          </div>
        </div>
      )}
    </>
  );
}
