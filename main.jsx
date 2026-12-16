import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import AppShell from './layout.jsx';
import Home from './pages/Home.jsx';
import Movies from './pages/Movies.jsx';
import Series from './pages/Series.jsx';
import Search from './pages/Search.jsx';
import MovieDetail from './pages/MovieDetail.jsx';
import SeriesDetail from './pages/SeriesDetail.jsx';
import AdminLogin from './pages/AdminLogin.jsx';

const createLocalSdk = () => {
  const getList = (entity) => {
    try {
      return JSON.parse(localStorage.getItem(`fm_${entity}`) || '[]');
    } catch {
      return [];
    }
  };
  const saveList = (entity, list) => {
    localStorage.setItem(`fm_${entity}`, JSON.stringify(list));
  };

  return {
    entities: new Proxy({}, {
      get: (_, entity) => ({
        list: async () => getList(entity),
        filter: async (query = {}) =>
          getList(entity).filter((item) =>
            Object.entries(query).every(([k, v]) => item[k] === v)
          ),
        get: async (id) => getList(entity).find((i) => i.id === id) || null,
        create: async (data) => {
          const list = getList(entity);
          const item = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...data };
          saveList(entity, [item, ...list]);
          return item;
        },
        update: async (id, data) => {
          const list = getList(entity).map((i) => (i.id === id ? { ...i, ...data } : i));
          saveList(entity, list);
          return list.find((i) => i.id === id);
        },
        delete: async (id) => {
          saveList(entity, getList(entity).filter((i) => i.id !== id));
          return { success: true };
        },
      }),
    }),
    auth: {
      login: async (email) => {
        const u = { email, role: 'admin', name: 'Admin' };
        localStorage.setItem('fm_user', JSON.stringify(u));
        return u;
      },
      logout: async () => {
        localStorage.removeItem('fm_user');
      },
    },
  };
};

const sdk = createLocalSdk();

function Root() {
  const [path, setPath] = useState(window.location.pathname || '/');
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('fm_user')); } catch { return null; }
  });

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (to) => {
    if (!to) return;
    window.history.pushState({}, '', to);
    setPath(to.split('?')[0]);
    window.scrollTo(0, 0);
  };

  let PageComponent = Home;
  let pageName = 'Home';
  const params = {};

  if (path.startsWith('/films')) { PageComponent = Movies; pageName = 'Movies'; }
  else if (path.startsWith('/series')) { PageComponent = Series; pageName = 'Series'; }
  else if (path.startsWith('/recherche')) { PageComponent = Search; pageName = 'Search'; }
  else if (path.startsWith('/film/')) { PageComponent = MovieDetail; pageName = 'MovieDetail'; params.slug = path.replace('/film/', ''); }
  else if (path.startsWith('/serie/')) { PageComponent = SeriesDetail; pageName = 'SeriesDetail'; params.id = path.replace('/serie/', ''); }
  else if (path.startsWith('/admin')) { PageComponent = AdminLogin; pageName = 'AdminLogin'; }

  return (
    <AppShell
      sdk={sdk}
      user={user}
      setUser={setUser}
      currentPage={pageName}
      actualPage={pageName}
      navigate={navigate}
    >
      <PageComponent sdk={sdk} user={user} setUser={setUser} navigate={navigate} params={params} />
    </AppShell>
  );
}

ReactDOM.createRoot(document.getElementById('racine')).render(<Root />);
