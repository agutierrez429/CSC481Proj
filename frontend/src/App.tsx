import React from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { queryClient } from './lib/queryClient';
import { api, setToken, getToken } from './lib/api';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profiles from './pages/Profiles';
import Communities from './pages/Communities';
import CommunityFeed from './pages/CommunityFeed';
import Messages from './pages/Messages';
import 'leaflet/dist/leaflet.css';

function Nav() {
  const nav = useNavigate();
  const authed = !!getToken();

  async function deleteAccount() {
    const confirmed = window.confirm(
      'Delete your account permanently? This cannot be undone.',
    );
    if (!confirmed) return;

    try {
      await api.delete('/auth/delete/');
      setToken(null);
      nav('/');
    } catch {
      window.alert('Could not delete account right now. Please try again.');
    }
  }

  return (
    <div className='nav'>
      <div className='inner'>
        <Link to='/' className='row' style={{ gap: 8 }}>
          <span style={{ fontWeight: 800 }}>Community Share</span>
        </Link>

        <div style={{ flex: 1 }} />

        <Link to='/profiles' className='pill'>
          Profiles
        </Link>
        <Link to='/communities' className='pill'>
          Communities
        </Link>
        {authed && (
          <Link to='/messages' className='pill'>
            Messages
          </Link>
        )}

        {authed ? (
          <div className='row'>
            <button
              className='btn secondary'
              onClick={() => {
                setToken(null);
                nav('/login');
              }}
            >
              Log out
            </button>
            <button
              className='btn secondary'
              onClick={deleteAccount}
              style={{ border: '1px solid #b84a5f', color: '#ffd7de' }}
            >
              Delete account
            </button>
          </div>
        ) : (
          <Link to='/login' className='btn'>
            Log in
          </Link>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Nav />
      <div className='container'>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/login' element={<Login />} />
          <Route path='/register' element={<Register />} />
          <Route path='/profiles' element={<Profiles />} />
          <Route path='/communities' element={<Communities />} />
          <Route path='/communities/:id' element={<CommunityFeed />} />
          <Route path='/messages' element={<Messages />} />
        </Routes>
      </div>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
