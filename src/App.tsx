import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProjectIndex } from './index/ProjectIndex';

const ExperiencePage = lazy(() => import('./experience/ExperiencePage'));

function Loading() {
  return <div className="boot" aria-label="Loading the Nexora Experience" />;
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Navigate to="/experience" replace />} />
        <Route path="/experience/index" element={<ProjectIndex />} />
        <Route path="/experience/index/:slug" element={<ProjectIndex />} />
        <Route path="/experience/showreel" element={<ExperiencePage mode="showreel" />} />
        <Route path="/experience/*" element={<ExperiencePage mode="experience" />} />
        <Route path="*" element={<Navigate to="/experience" replace />} />
      </Routes>
    </Suspense>
  );
}
