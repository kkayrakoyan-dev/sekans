import { searchOne, type SearchResult } from './tmdb';

/**
 * TMDB ödül bilgisi tutmadığı için kazananlar burada elle listelenir.
 * Her kayıt: [ödül yılı, özgün adı, yapım yılı]. Uygulama TMDB'de ad + yılla eşleştirir.
 */
export interface Award { key: string; name: string; short: string; type: 'movie' | 'tv'; winners: [number, string, number][] }

export const AWARDS: Award[] = [
  {
    key: 'oscar-en-iyi-film', name: 'Oscar · En İyi Film', short: 'Oscar', type: 'movie',
    winners: [
      [1973, 'The Godfather', 1972], [1975, 'The Godfather Part II', 1974], [1990, 'Driving Miss Daisy', 1989],
      [1991, 'Dances with Wolves', 1990], [1992, 'The Silence of the Lambs', 1991], [1993, 'Unforgiven', 1992],
      [1994, "Schindler's List", 1993], [1995, 'Forrest Gump', 1994], [1996, 'Braveheart', 1995],
      [1997, 'The English Patient', 1996], [1998, 'Titanic', 1997], [1999, 'Shakespeare in Love', 1998],
      [2000, 'American Beauty', 1999], [2001, 'Gladiator', 2000], [2002, 'A Beautiful Mind', 2001],
      [2003, 'Chicago', 2002], [2004, 'The Lord of the Rings: The Return of the King', 2003], [2005, 'Million Dollar Baby', 2004],
      [2006, 'Crash', 2005], [2007, 'The Departed', 2006], [2008, 'No Country for Old Men', 2007],
      [2009, 'Slumdog Millionaire', 2008], [2010, 'The Hurt Locker', 2009], [2011, "The King's Speech", 2010],
      [2012, 'The Artist', 2011], [2013, 'Argo', 2012], [2014, '12 Years a Slave', 2013],
      [2015, 'Birdman', 2014], [2016, 'Spotlight', 2015], [2017, 'Moonlight', 2016],
      [2018, 'The Shape of Water', 2017], [2019, 'Green Book', 2018], [2020, 'Parasite', 2019],
      [2021, 'Nomadland', 2020], [2022, 'CODA', 2021], [2023, 'Everything Everywhere All at Once', 2022],
      [2024, 'Oppenheimer', 2023], [2025, 'Anora', 2024],
    ],
  },
  {
    key: 'emmy-drama', name: 'Emmy · En İyi Drama Dizisi', short: 'Emmy', type: 'tv',
    winners: [
      [2000, 'The West Wing', 1999], [2004, 'The Sopranos', 1999], [2005, 'Lost', 2004], [2006, '24', 2001],
      [2008, 'Mad Men', 2007], [2012, 'Homeland', 2011], [2013, 'Breaking Bad', 2008], [2015, 'Game of Thrones', 2011],
      [2017, "The Handmaid's Tale", 2017], [2020, 'Succession', 2018], [2021, 'The Crown', 2016],
      [2024, 'Shōgun', 2024], [2025, 'The Pitt', 2025],
    ],
  },
  {
    key: 'emmy-komedi', name: 'Emmy · En İyi Komedi Dizisi', short: 'Emmy', type: 'tv',
    winners: [
      [2002, 'Friends', 1994], [2003, 'Everybody Loves Raymond', 1996], [2004, 'Arrested Development', 2003],
      [2006, 'The Office', 2005], [2007, '30 Rock', 2006], [2010, 'Modern Family', 2009], [2015, 'Veep', 2012],
      [2018, 'The Marvelous Mrs. Maisel', 2017], [2019, 'Fleabag', 2016], [2020, "Schitt's Creek", 2015],
      [2021, 'Ted Lasso', 2020], [2023, 'The Bear', 2022], [2024, 'Hacks', 2021], [2025, 'The Studio', 2025],
    ],
  },
];

export interface AwardItem extends SearchResult { awardYear: number }

/** Ödül listesini TMDB'de eşleştirir; bulunamayanlar atlanır. En yeni ödül en üstte. */
export async function awardItems(a: Award): Promise<AwardItem[]> {
  const found = await Promise.all(a.winners.map(async ([awardYear, title, year]) => {
    try {
      const r = await searchOne(a.type, title, year);
      return r ? { ...r, awardYear } : null;
    } catch { return null; }
  }));
  return found.filter((x): x is AwardItem => !!x).sort((x, y) => y.awardYear - x.awardYear);
}
