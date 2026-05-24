import { useState, useRef } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import './new.css';

interface CreatePanelProps {
  onPostSuccess: () => void;
}

export default function CreatePanel({ onPostSuccess }: CreatePanelProps) {
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle text change
  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (e.target.value.length <= 500) {
      setText(e.target.value);
    }
  };

  // Handle file select
  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  // Trigger file input dialog
  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Remove selected image
  const removeImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview(null);
  };

  // Drag and drop handlers
  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  // Handle form submission
  const handlePost = async () => {
    if (!text.trim() && !imageFile) return;
    setSending(true);

    try {
      const formData = new FormData();
      formData.append('caption', text);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await fetch('http://localhost:5000/api/posts', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to create post');
      }

      // Clear states
      setText('');
      removeImage();
      
      // Notify parent to switch to feed tab and reload posts
      onPostSuccess();
    } catch (error) {
      console.error('Error posting:', error);
      alert('Could not submit post. Make sure your server is running on port 5000.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cb-create-card" id="cb-create-card">
      <div className="cb-create-card-header">
        <div className="cb-create-avatar-anon">👤</div>
        <div className="cb-create-info">
          <span className="cb-create-name">Anonymous Post</span>
          <span className="cb-create-subtitle">Share your thoughts anonymously</span>
        </div>
      </div>

      <div className="cb-textarea-wrapper">
        <textarea
          id="cb-create-textarea"
          className="cb-create-textarea-custom"
          placeholder="What's happening? Let the community know..."
          value={text}
          onChange={handleTextChange}
          rows={5}
        />
        <span className="cb-char-counter">{text.length}/500</span>
      </div>

      {/* Image Upload Zone */}
      <div 
        className={`cb-upload-zone ${dragActive ? 'drag-active' : ''} ${imagePreview ? 'has-preview' : ''}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={imagePreview ? undefined : triggerFileInput}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="cb-hidden-file-input"
          onChange={handleFileChange}
        />

        {imagePreview ? (
          <div className="cb-upload-preview-container">
            <img src={imagePreview} alt="Preview" className="cb-upload-preview-image" />
            <button className="cb-remove-preview-btn" onClick={removeImage} aria-label="Remove image">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
              </svg>
            </button>
          </div>
        ) : (
          <div className="cb-upload-prompt">
            <div className="cb-upload-icon-wrapper">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
                <path d="M21 15l-5-5L5 21" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="cb-upload-text-main">Drag and drop your image here, or <span>browse</span></p>
            <p className="cb-upload-text-sub">Supports PNG, JPG, JPEG up to 10MB</p>
          </div>
        )}
      </div>

      <div className="cb-create-card-footer">
        <button
          id="cb-post-submit"
          className={`cb-post-submit-btn ${(text.trim() || imageFile) ? 'active' : ''}`}
          onClick={handlePost}
          disabled={(!text.trim() && !imageFile) || sending}
        >
          {sending ? (
            <div className="cb-btn-spinner-wrap">
              <div className="cb-btn-spinner"></div>
              <span>Sharing...</span>
            </div>
          ) : 'Post anonymously'}
        </button>
      </div>
    </div>
  );
}
