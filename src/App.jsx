import { lazy } from 'react';
import { Route } from 'react-router-dom';
import PageTransition from './transition/PageTransition.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.jsx'));

export default function App() {
  return (
    <PageTransition>
      <Route path="/" element={<HomePage />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="*" element={<HomePage />} />
    </PageTransition>
  );
}
