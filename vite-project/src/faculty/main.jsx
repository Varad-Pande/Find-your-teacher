import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import FacultyApp from './FacultyApp.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FacultyApp />
  </StrictMode>
);
