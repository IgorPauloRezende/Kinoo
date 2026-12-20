import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import {AuthProvider} from './context/AuthContext.tsx';
import {TVModeProvider} from './context/TVModeContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <TVModeProvider>
        <App />
      </TVModeProvider>
    </AuthProvider>
  </ErrorBoundary>,
);
