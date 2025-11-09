import React, { useState, useRef } from 'react';
import axios from 'axios';
import './RetrieveForm.css';

function UploadForm() {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState('text'); // 'text', 'imageVideo', 'file'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    // Check file size (100MB limit)
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (selectedFile.size > maxSize) {
      setError('File size too large. Maximum size is 100MB.');
      setFile(null);
      setFilePreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const fileType = selectedFile.type;

    // Validate file type based on selected mode
    if (mode === 'imageVideo') {
      if (!fileType.startsWith('image/') && !fileType.startsWith('video/')) {
        setError('Please select an image or video file.');
        setFile(null);
        setFilePreview(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
    } else if (mode === 'file') {
      if (fileType.startsWith('image/') || fileType.startsWith('video/')) {
        setError('Please select a file (not an image or video). Use Image/Video mode for media files.');
        setFile(null);
        setFilePreview(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
    }

    setFile(selectedFile);
    setError('');

    // Create preview for images and videos
    if (fileType.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreview({ type: 'image', url: reader.result });
      };
      reader.readAsDataURL(selectedFile);
    } else if (fileType.startsWith('video/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFilePreview({ type: 'video', url: reader.result });
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setFilePreview(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (mode === 'text') {
      if (!text.trim()) {
        setError('Please enter some text');
        setLoading(false);
        return;
      }
      try {
        const res = await axios.post(`https://copy-ninja-backend.onrender.com/api/clipboard/text`, { text });
        setCode(res.data.code);
        setText('');
      } catch (err) {
        console.error("Text upload failed", err);
        if (err.response?.data?.error) {
          setError(err.response.data.error);
        } else {
          setError('Failed to upload text. Please try again.');
        }
      }
    } else {
      if (!file) {
        setError('Please select a file');
        setLoading(false);
        return;
      }
      const formData = new FormData();
      formData.append('file', file);
      try {
        const res = await axios.post(`https://copy-ninja-backend.onrender.com/api/clipboard/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setCode(res.data.code);
        setFile(null);
        setFilePreview(null);
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (err) {
        console.error("File upload failed", err);
        if (err.response?.data?.error) {
          setError(err.response.data.error);
        } else if (err.response?.status === 413 || err.message?.includes('size')) {
          setError('File size too large. Maximum size is 100MB.');
        } else {
          setError('Failed to upload file. Please try again.');
        }
      }
    }
    setLoading(false);
  };

  const handleCopyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="upload-section">
      <h2>Upload</h2>

      {/* Toggle: Text, Image/Video, or File */}
      <div className="toggle-upload">
        <label className={mode === 'text' ? 'active' : ''}>
          <input
            type="radio"
            value="text"
            checked={mode === 'text'}
            onChange={() => {
              setMode('text');
              setFile(null);
              setFilePreview(null);
              setError('');
              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
          /> Text
        </label>
        <label className={mode === 'imageVideo' ? 'active' : ''}>
          <input
            type="radio"
            value="imageVideo"
            checked={mode === 'imageVideo'}
            onChange={() => {
              setMode('imageVideo');
              setFile(null);
              setFilePreview(null);
              setError('');
              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
          /> Image/Video
        </label>
        <label className={mode === 'file' ? 'active' : ''}>
          <input
            type="radio"
            value="file"
            checked={mode === 'file'}
            onChange={() => {
              setMode('file');
              setFile(null);
              setFilePreview(null);
              setError('');
              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
          /> File
        </label>
      </div>

      <form onSubmit={handleSubmit}>
        {mode === 'text' ? (
          <>
            <textarea
              placeholder="Enter text to share..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows="6"
            ></textarea>
            <button type="submit" disabled={loading}>
              {loading ? 'Uploading...' : 'Upload Text'}
            </button>
          </>
        ) : mode === 'imageVideo' ? (
          <>
            <div className="file-input-wrapper">
              <input 
                ref={fileInputRef}
                type="file" 
                onChange={handleFileChange}
                accept="image/*,video/*"
                id="imageVideo-input"
              />
              <label htmlFor="imageVideo-input" className="file-input-label">
                {file ? `Selected: ${file.name}` : 'Choose Image or Video'}
              </label>
            </div>
            {file && (
              <div className="file-info">
                <p><strong>File:</strong> {file.name}</p>
                <p><strong>Size:</strong> {formatFileSize(file.size)}</p>
                <p><strong>Type:</strong> {file.type || 'Unknown'}</p>
              </div>
            )}
            {filePreview && filePreview.type === 'image' && (
              <div className="preview-container">
                <img src={filePreview.url} alt="Preview" className="preview-image" />
              </div>
            )}
            {filePreview && filePreview.type === 'video' && (
              <div className="preview-container">
                <video src={filePreview.url} controls className="preview-video">
                  Your browser does not support video playback.
                </video>
              </div>
            )}
            <button type="submit" disabled={loading || !file}>
              {loading ? 'Uploading...' : 'Upload Image/Video'}
            </button>
          </>
        ) : (
          <>
            <div className="file-input-wrapper">
              <input 
                ref={fileInputRef}
                type="file" 
                onChange={handleFileChange}
                accept="*"
                id="file-input"
              />
              <label htmlFor="file-input" className="file-input-label">
                {file ? `Selected: ${file.name}` : 'Choose File'}
              </label>
            </div>
            {file && (
              <div className="file-info">
                <p><strong>File:</strong> {file.name}</p>
                <p><strong>Size:</strong> {formatFileSize(file.size)}</p>
                <p><strong>Type:</strong> {file.type || 'Unknown'}</p>
              </div>
            )}
            <button type="submit" disabled={loading || !file}>
              {loading ? 'Uploading...' : 'Upload File'}
            </button>
          </>
        )}
      </form>

      {error && <p className="error">{error}</p>}

      {code && (
        <div className="code-display-container">
          <p className="code-display">
            <strong>Your Code:</strong> <span className="code-value">{code}</span>
          </p>
          <div className="code-actions">
            <button className="copy-code-btn" onClick={handleCopyCode}>
              {copied ? '✓ Copied!' : '📋 Copy Code'}
            </button>
            <button 
              className="new-upload-btn" 
              onClick={() => {
                setCode('');
                setFile(null);
                setFilePreview(null);
                setText('');
                setError('');
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
            >
              ➕ New Upload
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UploadForm;
