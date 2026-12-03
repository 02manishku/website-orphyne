/* Projects: the 3D media ring, five-card intro and clock-dial menu. */
import { useLayoutEffect } from 'react';
import { usePageReady } from '../transition/PageTransition.jsx';
import { useScene } from './useScene.js';
import '../projects/projects.css';

const MODULES = [
  { name: 'projects-scene', load: () => import('../projects/projectsScene.js'), rootId: 'projects-root' },
];

export default function ProjectsPage() {
  const markReady = usePageReady();

  useLayoutEffect(() => {
    document.title = 'Projects | Orphyne';
    document.documentElement.classList.add('route-projects');
    return () => {
      document.documentElement.classList.remove('route-projects');
      document.body.style.cursor = '';
    };
  }, []);

  useScene(MODULES, { onReady: () => markReady() });

  return (
    <div id="projects-root">
      <a className="skip-link" href="#main">Skip to main content</a>

      <header className="header">
        <div className="container">
          <svg className="brand-time" viewBox="0 0 401 228" aria-hidden="true">
            <g transform="rotate(-24 200 114)">
              <text id="tagline-1" x="200" y="112" textAnchor="middle" />
              <text id="tagline-2" x="200" y="172" textAnchor="middle" />
            </g>
          </svg>
          <div className="header-grid">
            <div className="header-left"><button className="back-btn" type="button">Back</button></div>
            <a className="logo" href="/" aria-label="Home"><span id="logo-text" /></a>
            <ul className="header-link-list" role="list" id="header-links" />
          </div>
        </div>
      </header>

      <main className="page-wrapper" id="main" data-home-active="" data-home-phase="loading">
        <div className="ring-stage" aria-hidden="true"><canvas id="ring-canvas" /></div>
        <div className="intro-card-stage" aria-hidden="true"><canvas id="intro-canvas" /></div>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-text footer-left">© All rights reserved. <span id="footer-year" /></div>
            <nav className="nav clock-menu" aria-labelledby="menu-title" data-clock-menu=""
                 data-intro-locked="true" data-intro-state="categories">
              <h2 className="sr-only" id="menu-title">Menu</h2>
              <div className="clock-menu__viewport">
                <ul className="clock-menu__dial" role="list" />
                <div className="clock-menu__clock" aria-hidden="true">
                  <span className="clock-menu__hand clock-menu__hand--hour" />
                  <span className="clock-menu__hand clock-menu__hand--minute" />
                  <span className="clock-menu__pin" />
                </div>
              </div>
            </nav>
            <div className="footer-text footer-right" id="footer-credit" />
          </div>
        </div>
      </footer>
    </div>
  );
}
