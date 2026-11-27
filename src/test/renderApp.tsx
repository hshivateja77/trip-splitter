import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { sampleTrip } from '../data/sampleTrip';
import { setupStore } from '../store';
import type { TripData } from '../types';

/** Renders the whole app on a route with a fresh store (sample data unless told otherwise). */
export function renderApp(route = '/', trip: TripData = sampleTrip) {
  const store = setupStore({ trip });
  const user = userEvent.setup();
  const view = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );
  return { store, user, ...view };
}
