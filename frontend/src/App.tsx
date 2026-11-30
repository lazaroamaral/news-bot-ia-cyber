import { Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Home } from '@/pages/Home';
import { ArticlePage } from '@/pages/ArticlePage';
import { SearchPage } from '@/pages/SearchPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { SourcesPage } from '@/pages/SourcesPage';
import { StatsPage } from '@/pages/StatsPage';
import { NotFound } from '@/pages/NotFound';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="categories/:category" element={<CategoriesPage />} />
        <Route path="sources" element={<SourcesPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="article/:slug" element={<ArticlePage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}