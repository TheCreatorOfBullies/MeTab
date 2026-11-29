import { useHashRoute } from './utils/router.js';
import Header from './components/Header/Header.jsx';
import Sidebar from './components/Sidebar/Sidebar.jsx';
import BottomNav from './components/BottomNav/BottomNav.jsx';
import Feed from './components/Feed/Feed.jsx';
import SearchResults from './components/SearchResults/SearchResults.jsx';
import WatchPage from './components/WatchPage/WatchPage.jsx';
import HistoryView from './components/HistoryView/HistoryView.jsx';
import WatchLaterView from './components/WatchLater/WatchLaterView.jsx';
import MusicPlayer from './components/Media/MusicPlayer.jsx';
import Settings from './components/Settings/Settings.jsx';

/**
 * Корневой компонент: маршрутизация по хэшам, адаптивная обёртка
 * (боковая панель на десктопе, нижняя навигация на телефоне).
 */
export default function App() {
  const route = useHashRoute();

  const renderPage = () => {
    switch (route.name) {
      case 'search':
        return <SearchResults query={route.params.q || ''} />;
      case 'watch':
        return <WatchPage videoId={route.params.v || ''} />;
      case 'history':
        return <HistoryView />;
      case 'watchlater':
        return <WatchLaterView />;
      case 'player':
        return <MusicPlayer initialView={route.params.view === 'albums' ? 'albums' : 'library'} />;
      case 'settings':
        return <Settings />;
      case 'feed':
      default:
        return <Feed initialCategory={route.params?.cat || 'all'} />;
    }
  };

  return (
    <div className="app">
      <Header />
      <div className="app__body">
        <Sidebar />
        <main className="app__content">{renderPage()}</main>
      </div>
      <BottomNav />
    </div>
  );
}
