import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { loadTrip } from './lib/storage';
import { setupStore } from './store';
import './index.css';

const container = document.getElementById('root');
if (container === null) throw new Error('Missing #root element');

const store = setupStore({ trip: loadTrip() });

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
