import DataLoadError from '../components/DataLoadError';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';

import { TfcProvider } from '../context/TfcContext';
import PublicHeader from '../partials/PublicHeader';
import TfcFooter from '../partials/TfcFooter';

import AccesoDenegado from '../pages/public/AccesoDenegado';
import DirectorioPublico from '../pages/public/DirectorioPublico';
import Landing from '../pages/public/Landing';
import Login from '../pages/public/Login';
import NoEncontrado from '../pages/public/NoEncontrado';
import Recuperar from '../pages/public/Recuperar';
import RegistroAsesor from '../pages/public/RegistroAsesor';
import RegistroCoordinador from '../pages/public/RegistroCoordinador';
import RegistroEstudiante from '../pages/public/RegistroEstudiante';
import ProtectedRole from '../components/ProtectedRole';
import TfcHeader from '../partials/TfcHeader';
import MiCuenta from '../pages/shared/MiCuenta';
import CoordinatorHome from '../pages/public/CoordinatorHome';
import ComoFunciona from '../pages/public/ComoFunciona';
import Cronograma from '../pages/public/Cronograma';
import PreguntasFrecuentes from '../pages/public/PreguntasFrecuentes';

function PublicLayout() {
  return (
    <>
      <PublicHeader />

      <main className="tfc-main">
        <div className="tfc-content-width">
          <DataLoadError />
          <Outlet />
        </div>
      </main>

      <TfcFooter />
    </>
  );
}

function PublicRoutes() {
  return (
    <Routes>
      <Route
        path="/coordinator"
        element={
          <ProtectedRole role="coordinator">
            <TfcHeader role="coordinator" />
            <main className="tfc-main">
              <div className="tfc-content-width">
                <DataLoadError />
                <Outlet />
              </div>
            </main>
            <TfcFooter />
          </ProtectedRole>
        }
      >
        <Route index element={<CoordinatorHome />} />
        <Route path="cuenta" element={<MiCuenta />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/como-funciona" element={<ComoFunciona />} />
        <Route path="/cronograma" element={<Cronograma />} />
        <Route path="/preguntas-frecuentes" element={<PreguntasFrecuentes />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro-estudiante" element={<RegistroEstudiante />} />
        <Route path="/registro-asesor" element={<RegistroAsesor />} />
        <Route path="/registro-coordinador" element={<RegistroCoordinador />} />
        <Route path="/recuperar" element={<Recuperar />} />
        <Route path="/directorio-publico" element={<DirectorioPublico />} />
        <Route path="/acceso-denegado" element={<AccesoDenegado />} />
        <Route path="/pagina-no-encontrada" element={<NoEncontrado />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <TfcProvider>
      <PublicRoutes />
    </TfcProvider>
  );
}

const root = document.getElementById('root');

if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
}
