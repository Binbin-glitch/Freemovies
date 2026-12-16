import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import * as LayoutMod from './layout.jsx';
import * as HomeMod from './pages/Home.jsx';
import * as MoviesMod from './pages/Movies.jsx';
import * as SeriesMod from './pages/Series.jsx';
import * as SearchMod from './pages/Search.jsx';
import * as MovieDetailMod from './pages/MovieDetail.jsx';
import * as SeriesDetailMod from './pages/SeriesDetail.jsx';
import * as AdminLoginMod from './pages/AdminLogin.jsx';

const pick = (mod, name) =>
  mod.default || mod[name] || Object.values(mod).find((v) => typeof v === 'function') || (({ children }) => children || null);

const AppShell = pick(LayoutMod, 'AppShell');
const Home = pick(HomeMod, 'Home');
const Movies = pick(MoviesMod, 'Movies');
const Series = pick(SeriesMod, 'Series');
const Search = pick(SearchMod, 'Search');
const MovieDetail = pick(MovieDetailMod, 'MovieDetail');
const SeriesDetail = pick(SeriesDetailMod, 'SeriesDetail');
const AdminLogin = pick(AdminLoginMod, 'AdminLogin');

const getList = (entity) => {
  try { return JSON.parse(localStorage.getItem(`fm_${entity}`) || '[]'); }
  catch { return []; }
};
const saveList = (entity, list) => localStorage.setItem(`fm_${entity}`, JSON.stringify(list));

const makeEntity = (entity) => ({
  list: async () => getList(entity),
  filter: async (query = {}) =>
    getList(entity).filter((item) => Object.entries(query).every(([k, v]) => item[k] === v)),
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
});

const sdk = {
  getPublicAll: async (entity, opts = {}) => {
    let data = getList(entity);
    if (opts.filterField) data = data.filter((i) => i[opts.filterField] === opts.filterValue);
    if (opts.limit) data = data.slice(0, opts.limit);
    return { data };
  },
  entities: new Proxy({}, { get: (_, entity) => makeEntity(entity) }),
  auth: {
    login: async (email) => {
      const u = { email, role: 'admin', name: 'Admin' };
      localStorage.setItem('fm_user', JSON.stringify(u));
      return u;
    },
    logout: async () => localStorage.removeItem('fm_user'),
  },
};

const SCHEMA = {
  title: 'FreeMovies',
  logo: {},
  pages: [
    { name: 'Home', title: 'Accueil', route: '/', auth: false },
    { name: 'Movies', title: 'Films', route: '/films', auth: false },
    { name: 'Series', title: 'Séries', route: '/series', auth: false },
    { name: 'Search', title: 'Recherche', route: '/recherche', auth: false },
    { name: 'AdminLogin', title: 'Admin', route: '/admin', auth: true },
  ],
};

const ROUTE_MAP = {
  Home: '/',
  Accueil: '/',
  Movies: '/films',
  Films: '/films',
  Series: '/series',
  Séries: '/series',
  Search: '/recherche',
  Recherche: '/recherche',
  AdminLogin: '/admin',
  Admin: '/admin',
};

function Root() {
  const [path, setPath] = useState(window.location.pathname || '/');
  const [lang, setLang] = useState('fr');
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
    const target = ROUTE_MAP[to] || (to.startsWith('/') ? to : `/${to.toLowerCase()}`);
    window.history.pushState({}, '', target);
    setPath(target.split('?')[0]);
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
      isLoggedIn={!!user}
      setUser={setUser}
      currentPage={pageName}
      actualPage={pageName}
      navigate={navigate}
      activeLang={lang}
      setActiveLang={setLang}
      dir="ltr"
      schema={SCHEMA}
    >
      <PageComponent sdk={sdk} user={user} setUser={setUser} navigate={navigate} params={params} />
    </AppShell>
  );
}

ReactDOM.createRoot(document.getElementById('racine')).render(<Root />);
