import React, { useEffect } from 'react';
import UploadForm from './components/UploadForm';
import RetrieveForm from './components/RetrieveForm';

export default function App() {
  useEffect(() => {
    // If you had other side effects, you can keep them here
  }, []);

  return (
    <div className="container">
      <h1 aria-label="Copy Ninja">📋 Copy Ninja</h1>
      <p style={{ color: '#fff', textAlign: 'center', marginTop: 6 }}>
        Share text or files instantly with a short code.
      </p>

      <UploadForm />
      <hr />
      <RetrieveForm />
    </div>
  );
}
