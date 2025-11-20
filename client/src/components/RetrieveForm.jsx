import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './RetrieveForm.css';

function RetrieveForm() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mediaUrl, setMediaUrl] = useState(null);
  const [valid, setValid] = useState(false);

  const retrieve = async (e) => {
    if (e) e.preventDefault(); // Prevent form from reloading page
    if (!code.trim()) {
      setResult({ error: 'Please enter a code' });
      return;
    }

    setLoading(true);
    setResult(null);
    setMediaUrl(null);
    setCopied(false);

    try {
      const res = await axios.get(`/api/clipboard/${code}`);
      const data = res.data;
      setResult(data);

      // Handle different content types
      if (data.type === 'text') {
        // Text content is already in the response
      } else {
        // For images, videos, and files, auto-download
        const downloadUrl = `/api/clipboard/${code}/download`;
        setMediaUrl(downloadUrl);
        
        // Automatically trigger download
        try {
          const fileRes = await axios.get(downloadUrl, {
            responseType: 'blob',
          });

          const blob = new Blob([fileRes.data]);
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = data.originalName || 'downloaded_file';
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.URL.revokeObjectURL(url);
        } catch (downloadErr) {
          console.error("Download error:", downloadErr);
          setResult({ ...data, downloadError: 'Failed to download file. You can try downloading manually.' });
        }
      }
    } catch (err) {
      console.error(err);
      if (err.response?.data?.error) {
        setResult({ error: err.response.data.error });
      } else if (err.response?.status === 404) {
        setResult({ error: 'Code not found or expired' });
      } else {
        setResult({ error: 'Failed to retrieve content. Please try again.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const checkHead = async (value) => {
    if (!value || value.length !== 4) { setValid(false); return; }
    try { await axios.head(`/api/clipboard/${value}`); setValid(true); } catch { setValid(false); }
  };

  useEffect(() => {
    const m = window.location.pathname.match(/^\/(\d{4})$/);
    if (m) {
      const c = m[1];
      setCode(c);
      retrieve();
    }
  }, []);

  const handleCopy = async () => {
    if (!result?.content) return;
    try {
      await navigator.clipboard.writeText(result.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const handleDownload = async () => {
    if (!mediaUrl || !result) return;
    
    try {
      const fileRes = await axios.get(mediaUrl, {
        responseType: 'blob',
      });

      const blob = new Blob([fileRes.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.originalName || 'downloaded_file';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download error:", err);
      setResult({ ...result, downloadError: 'Failed to download file. Please try again.' });
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const getTypeLabel = (result) => {
    if (result.type === 'text') return 'Text';
    if (result.fileCategory === 'image') return 'Image';
    if (result.fileCategory === 'video') return 'Video';
    return 'File';
  };

  return (
    <div className="retrieve-section">
      <h2>Retrieve</h2>
      <form onSubmit={retrieve}>
        <input
          type="text"
          placeholder="Enter Code"
          className="code-input"
          value={code}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, ''); // Only allow digits
            setCode(value);
            checkHead(value);
          }}
          maxLength="4"
          pattern="[0-9]*"
          inputMode="numeric"
        />
        <button type="submit" disabled={loading || !valid}>
          {loading ? 'Loading...' : 'Get'}
        </button>
      </form>

      {loading && <p className="loading">Loading...</p>}

      {result && !result.error && (
        <div className="result-container">
          <div className="result-header">
            <p><strong>Type:</strong> {getTypeLabel(result)}</p>
            {result.originalName && (
              <p><strong>Name:</strong> {result.originalName}</p>
            )}
            {result.fileSize && (
              <p><strong>Size:</strong> {formatFileSize(result.fileSize)}</p>
            )}
            {result.createdAt && (
              <p><strong>Created:</strong> {new Date(result.createdAt).toLocaleString()}</p>
            )}
            {typeof result.ttlMinutesRemaining === 'number' && (
              <p><strong>Time left:</strong> {result.ttlMinutesRemaining} min</p>
            )}
          </div>

          {/* Text Content */}
          {result.type === 'text' && result.content && (
            <div className="text-output">
              <div className="text-header">
                <p><strong>Content:</strong></p>
                <button className="copy-btn" onClick={handleCopy}>
                  {copied ? '✓ Copied!' : '📋 Copy'}
                </button>
              </div>
              <pre className="text-content">{result.content}</pre>
            </div>
          )}

          {/* Image/Video/File - Auto-downloaded */}
          {(result.fileCategory === 'image' || result.fileCategory === 'video' || result.fileCategory === 'file') && (
            <div className="file-download-container">
              <div className="download-success">
                <p className="download-message">
                  {result.downloadError ? (
                    <span className="error-text">{result.downloadError}</span>
                  ) : (
                    <>
                      <span className="success-icon">✓</span>
                      <strong>Download started!</strong>
                      <br />
                      <span className="download-info">Your {getTypeLabel(result).toLowerCase()} should start downloading automatically.</span>
                    </>
                  )}
                </p>
                {mediaUrl && (
                  <button className="download-btn" onClick={handleDownload}>
                    📥 Download Again
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {result?.error && (
        <div className="error-container">
          <p className="error">{result.error}</p>
          <button 
            className="clear-btn" 
            onClick={() => {
              setCode('');
              setResult(null);
              setMediaUrl(null);
            }}
          >
            Clear
          </button>
        </div>
      )}

      {result && !result.error && (
        <button 
          className="clear-btn" 
          onClick={() => {
            setCode('');
            setResult(null);
            setMediaUrl(null);
          }}
          style={{ marginTop: '15px', width: '100%' }}
        >
          Clear & New Search
        </button>
      )}
    </div>
  );
}

export default RetrieveForm;
