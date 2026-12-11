import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import NewAnalysis from './pages/NewAnalysis';
import AnalysisResult from './pages/AnalysisResult';
import History from './pages/History';
import Settings from './pages/Settings';
import Loading from './pages/Loading';
import Error from './pages/Error';
import NotFound from './pages/NotFound';
import ClientQuestions from './pages/ClientQuestions';
import ProjectBriefEditor from './pages/ProjectBriefEditor';

// Legacy demo pages kept on disk (not deleted) but no longer canonical routes.
// They can be re-mounted under /demo/* if needed before removal.
// import NewBrief from '../pages/NewBrief';
// import RequestAnalysis from '../pages/RequestAnalysis';

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="new-analysis" element={<NewAnalysis />} />
            <Route path="analysis/:id" element={<AnalysisResult />} />
            <Route path="questions/:id" element={<ClientQuestions />} />
            <Route path="brief/:id" element={<ProjectBriefEditor />} />
            <Route path="loading" element={<Loading />} />
            <Route path="error" element={<Error />} />
            <Route path="history" element={<History />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
