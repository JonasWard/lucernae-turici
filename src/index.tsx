import React from 'react';
import ReactDOM from 'react-dom/client';
import { Route, Routes, HashRouter as Router } from 'react-router-dom';
import './index.css';
import { LampConfigurator } from './components/LampConfigurator';
import { LandingPage } from './LandingPage';
import { openShareUrl } from './state/shareLink';

openShareUrl();

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
  <React.StrictMode>
    <Router>
      <Routes>
        <Route element={<LandingPage />} path='/' />
        <Route element={<LampConfigurator />} path='/configurator' />
        <Route element={<LampConfigurator />} path='/configurator/:stateString' />
      </Routes>
    </Router>
  </React.StrictMode>
);
