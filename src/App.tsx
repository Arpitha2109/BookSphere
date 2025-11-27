import { useState, useEffect } from 'react';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { Profile } from './components/Profile';
import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './utils/supabase/info';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [view, setView] = useState('login');
  const [accessToken, setAccessToken] = useState(null);
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState('User');
  const [checkingSession, setCheckingSession] = useState(true);

  const supabase = createClient(
    `https://${projectId}.supabase.co`,
    publicAnonKey
  );

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        
        if (!error && data.session?.access_token && data.session.user) {
          setAccessToken(data.session.access_token);
          setUserId(data.session.user.id);
          setUserName(data.session.user.user_metadata?.name || 'User');
          setView('profile');
        }
      } catch (err) {
        console.log(`Error checking session: ${err}`);
      } finally {
        setCheckingSession(false);
      }
    };

    checkSession();
  }, []);

  const handleLoginSuccess = (token, id, name) => {
    setAccessToken(token);
    setUserId(id);
    setUserName(name);
    setView('profile');
  };

  const handleRegisterSuccess = () => {
    setView('login');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAccessToken(null);
    setUserId(null);
    setUserName('User');
    setView('login');
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Loader2 className="size-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (view === 'profile' && accessToken) {
    return (
      <Profile
        accessToken={accessToken}
        userName={userName}
        onLogout={handleLogout}
      />
    );
  }

  if (view === 'register') {
    return (
      <Register
        onRegisterSuccess={handleRegisterSuccess}
        onSwitchToLogin={() => setView('login')}
      />
    );
  }

  return (
    <Login
      onLoginSuccess={handleLoginSuccess}
      onSwitchToRegister={() => setView('register')}
    />
  );
}
