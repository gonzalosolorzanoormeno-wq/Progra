import DataLoadError from '../components/DataLoadError';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';

import NoEncontrado from '../pages/public/NoEncontrado';
import ProtectedRole from '../components/ProtectedRole';
import { TfcProvider } from '../context/TfcContext';
import CabeceraAdvisor from '../partials/CabeceraAdvisor';
import FooterAdvisor from '../partials/FooterAdvisor';

import BandejaRevision from '../pages/advisor/BandejaRevision';
import MiFichaAsesor from '../pages/advisor/MiFichaAsesor';
import MisAsesorados from '../pages/advisor/MisAsesorados';
import PlanEntregablesAdvisor from '../pages/advisor/PlanEntregablesAdvisor';
import RevisarAvance from '../pages/advisor/RevisarAvance';
import SolicitudesRecibidas from '../pages/advisor/SolicitudesRecibidas';

import MiCuenta from '../pages/shared/MiCuenta';

function AdvisorLayout() {
  return (
    <ProtectedRole role="advisor">
      <CabeceraAdvisor />

      <main className="tfc-main">
        <div className="tfc-content-width">
          <DataLoadError />
          <Outlet />
        </div>
      </main>

      <FooterAdvisor />
    </ProtectedRole>
  );
}

function AdvisorRoutes() {
  return (
    <Routes>
      <Route path="/advisor" element={<AdvisorLayout />}>
        <Route index element={<Navigate to="asesorados" replace />} />
        <Route path="asesorados" element={<MisAsesorados />} />
        <Route path="solicitudes" element={<SolicitudesRecibidas />} />
        <Route path="revision" element={<BandejaRevision />} />
        <Route path="revision/:id" element={<RevisarAvance />} />
        <Route path="plan" element={<PlanEntregablesAdvisor />} />
        <Route path="ficha" element={<MiFichaAsesor />} />
        <Route path="cuenta" element={<MiCuenta />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <TfcProvider>
      <AdvisorRoutes />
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
