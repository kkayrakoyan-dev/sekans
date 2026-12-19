import { AppProvider } from './state';
import { Icon, useRoute } from './common';
import { Home } from './Home';
import { Discover } from './Discover';
import { ShowPage } from './ShowPage';
import { MoviePage } from './MoviePage';
import { Calendar } from './Calendar';
import { ListPage, Lists } from './Lists';
import { Profile } from './Profile';
import { Settings } from './Settings';
import { PersonPage } from './People';
import { AwardPage, CategoryPage, CollectionPage, FranchisePage } from './Browse';

const TABS = [
  ['', 'home', 'İzle'],
  ['kesfet', 'search', 'Keşfet'],
  ['takvim', 'cal', 'Takvim'],
  ['listeler', 'list', 'Listeler'],
  ['profil', 'user', 'Profil'],
] as const;

function Screen({ r }: { r: string[] }) {
  const [a, b] = r;
  const n = Number(b);
  switch (a) {
    case 'kesfet': return <Discover />;
    case 'dizi': return <ShowPage key={n} id={n} />;
    case 'film': return <MoviePage key={n} id={n} />;
    case 'takvim': return <Calendar />;
    case 'listeler': return <Lists />;
    case 'liste': return <ListPage key={b} id={b} />;
    case 'profil': return <Profile />;
    case 'ayarlar': return <Settings />;
    case 'kisi': return <PersonPage key={n} id={n} />;
    case 'odul': return <AwardPage key={b} k={b} />;
    case 'kategori': return <CategoryPage key={b} k={b} />;
    case 'koleksiyon': return <CollectionPage key={n} id={n} />;
    case 'evren': return <FranchisePage key={b} k={b} />;
    default: return <Home />;
  }
}

export function App() {
  const r = useRoute();
  const active = r[0] === 'liste' || r[0] === 'koleksiyon' || r[0] === 'evren' ? 'listeler' : r[0] === 'kategori' || r[0] === 'odul' ? 'kesfet' : r[0] ?? '';
  return (
    <AppProvider>
      <div className="shell">
        <nav className="tabbar" aria-label="Ana menü">
          <a className="brand" href="#/"><img src="./icon.svg" alt="" width="30" height="30" /> Sekans</a>
          {TABS.map(([path, icon, label]) => (
            <a key={path} href={'#/' + path} className={active === path && r[0] !== 'dizi' && r[0] !== 'film' ? 'on' : ''} aria-current={active === path ? 'page' : undefined}>
              <Icon n={icon} /><span>{label}</span>
            </a>
          ))}
        </nav>
        <main><Screen r={r} /></main>
      </div>
    </AppProvider>
  );
}
