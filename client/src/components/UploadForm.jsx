import React, { useState, useRef } from 'react';
import axios from 'axios';
import { QRCodeCanvas } from 'qrcode.react';
import './RetrieveForm.css';

function UploadForm() {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [code, setCode] = useState('');
  const [mode, setMode] = useState('text');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [expiresIn, setExpiresIn] = useState(60);
  const [pin, setPin] = useState('');
  const [shareIsText, setShareIsText] = useState(false);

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
    setProgress(0);

    if (mode === 'text') {
      if (!text.trim()) {
        setError('Please enter some text');
        setLoading(false);
        return;
      }
      try {
        const res = await axios.post(`/api/clipboard/text`, { text, expiresIn, pin: pin || undefined });
        setCode(res.data.code);
        setShareIsText(true);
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
      formData.append('expiresIn', String(expiresIn));
      if (pin) formData.append('pin', pin);
      try {
        const res = await axios.post(`/api/clipboard/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (pe) => {
            if (!pe.total) return;
            const pct = Math.round((pe.loaded / pe.total) * 100);
            setProgress(pct);
          }
        });
        setCode(res.data.code);
        setShareIsText(false);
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

  const onDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    const evt = { target: { files: [f] } };
    handleFileChange(evt);
  };

  const shareUrl = code ? (shareIsText ? `${window.location.origin}/${code}` : `${window.location.origin}/api/clipboard/${code}/download`) : '';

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
            <div className="row">
              <select value={expiresIn} onChange={(e) => setExpiresIn(parseInt(e.target.value, 10))} className="select">
                <option value={15}>Expires in 15 min</option>
                <option value={60}>Expires in 1 hour</option>
                <option value={1440}>Expires in 24 hours</option>
              </select>
              <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength="6" placeholder="PIN (optional)" className="pin" value={pin} onChange={(e)=>setPin(e.target.value.replace(/\D/g,''))} />
            </div>
            <button type="submit" disabled={loading}>
              {loading ? 'Uploading...' : 'Upload Text'}
            </button>
          </>
        ) : mode === 'imageVideo' ? (
          <>
            <div className="dropzone" onDragOver={(e)=>e.preventDefault()} onDrop={onDrop}>
              <p className="dropzone-text">Drag & drop here or choose</p>
            </div>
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
            {progress > 0 && (
              <div className="progress"><div className="progress-bar" style={{width: `${progress}%`}} /></div>
            )}
            <div className="row">
              <select value={expiresIn} onChange={(e) => setExpiresIn(parseInt(e.target.value, 10))} className="select">
                <option value={15}>Expires in 15 min</option>
                <option value={60}>Expires in 1 hour</option>
                <option value={1440}>Expires in 24 hours</option>
              </select>
              <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength="6" placeholder="PIN (optional)" className="pin" value={pin} onChange={(e)=>setPin(e.target.value.replace(/\D/g,''))} />
            </div>
            <button type="submit" disabled={loading || !file}>
              {loading ? 'Uploading...' : 'Upload Image/Video'}
            </button>
          </>
        ) : (
          <>
            <div className="dropzone" onDragOver={(e)=>e.preventDefault()} onDrop={onDrop}>
              <p className="dropzone-text">Drag & drop here or choose</p>
            </div>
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
            {progress > 0 && (
              <div className="progress"><div className="progress-bar" style={{width: `${progress}%`}} /></div>
            )}
            <div className="row">
              <select value={expiresIn} onChange={(e) => setExpiresIn(parseInt(e.target.value, 10))} className="select">
                <option value={15}>Expires in 15 min</option>
                <option value={60}>Expires in 1 hour</option>
                <option value={1440}>Expires in 24 hours</option>
              </select>
              <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength="6" placeholder="PIN (optional)" className="pin" value={pin} onChange={(e)=>setPin(e.target.value.replace(/\D/g,''))} />
            </div>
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
          {!shareIsText && (
            <a className="share-link" href={shareUrl} target="_blank" rel="noopener noreferrer">{shareUrl}</a>
          )}
          <div className="code-actions">
            <button className="copy-code-btn" onClick={handleCopyCode}>
              {copied ? '✓ Copied!' : '📋 Copy Code'}
            </button>
            {!shareIsText && (
              <button className="copy-code-btn" onClick={async()=>{await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(()=>setCopied(false),2000);}}>
                {copied ? '✓ Copied!' : '🔗 Copy Link'}
              </button>
            )}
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
                setProgress(0);
                setShareIsText(false);
              }}
            >
              ➕ New Upload
            </button>
          </div>
          {!shareIsText && (
            <div className="qr"><QRCodeCanvas value={shareUrl} size={128} bgColor="#fff" fgColor="#333"/></div>
          )}
        </div>
      )}
    </div>
  );
}

export default UploadForm;
