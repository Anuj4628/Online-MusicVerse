import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { PlayerProvider } from './context/PlayerContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/layout/Layout';
import GlobalPlayer from './components/player/GlobalPlayer';

// Auth Pages
import Login from './pages/Login';
import Register from './pages/Register';

import Explore from './pages/Explore';
import Discover from './pages/Discover';
import Playlists from './pages/Playlists';
import PlaylistPage from './pages/PlaylistPage';
import Profile from './pages/Profile';
import UploadTrack from './pages/UploadTrack';
import CommunityPage from './pages/CommunityPage';
import CollaborationPage from './pages/CollaborationPage';
import PodcastsPage from './pages/PodcastsPage';
import ArtistDashboard from './pages/ArtistDashboard';
import AdminPanel from './pages/AdminPanel';
import SubscriptionPage from './pages/SubscriptionPage';
import PaymentPage from './pages/PaymentPage';

import MusicGroups from './pages/MusicGroups';
import SearchResults from './pages/SearchResults';

function App() {
  return (
    <Router>
      <SocketProvider>
        <PlayerProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected Routes */}
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<Explore />} />
              <Route path="explore" element={<Explore />} />
              <Route path="discover" element={<Discover />} />
              <Route path="playlists" element={<Playlists />} />
              <Route path="playlists/:id" element={<PlaylistPage />} />
              <Route path="communities" element={<CommunityPage />} />
              <Route path="communities/:id" element={<CommunityPage />} />
              <Route path="groups" element={<MusicGroups />} />
              <Route path="collaborations" element={<CollaborationPage />} />
              <Route path="podcasts" element={<PodcastsPage />} />
              <Route path="podcasts/:id" element={<PodcastsPage />} />
              <Route path="profile" element={<Profile />} />
              <Route path="profile/:id" element={<Profile />} />
              <Route path="upload" element={<UploadTrack />} />
              <Route path="subscription" element={<SubscriptionPage />} />
              <Route path="payment" element={<PaymentPage />} />
              <Route path="search" element={<SearchResults />} />
              
              {/* Dashboards */}
              <Route path="dashboard/artist" element={<ArtistDashboard />} />
              <Route path="admin" element={<AdminPanel />} />
            </Route>
          </Routes>
          <GlobalPlayer />
        </PlayerProvider>
      </SocketProvider>
    </Router>
  );
}

export default App;
